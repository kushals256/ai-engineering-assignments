import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { reactGoalData } from "../seed/reactGoal.js";
import { addUtcDays } from "../utils/dates.js";

const MONGO_URI =
  process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/study-plan-generator-test";
const NOW = new Date("2026-12-10T09:00:00Z");

// Stub with the same invoke(messages) shape as ChatGoogle. No API key needed.
const stub = {
  calls: 0,
  lastMessages: null,
  reply: "Day 1: Hooks basics (1h) + practice (0.5h)\nDay 5: Revision",
  error: null,
  reset() {
    this.calls = 0;
    this.lastMessages = null;
    this.reply = "Day 1: Hooks basics (1h) + practice (0.5h)\nDay 5: Revision";
    this.error = null;
  },
  async invoke(messages) {
    this.calls++;
    this.lastMessages = messages;
    if (this.error) throw this.error;
    return { text: this.reply };
  },
};

let server, base;

before(async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.dropDatabase();
  await StudyPlan.init(); // build the unique previewId index
  server = createApp({ llm: stub, now: () => NOW }).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server?.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

beforeEach(async () => {
  stub.reset();
  await StudyPlan.deleteMany({});
  await StudyGoal.deleteMany({});
});

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const seedGoal = (overrides = {}) => StudyGoal.create({ ...reactGoalData(NOW), ...overrides });

test("seeded React goal: preview returns 5 days and 7.5 hours, prompt has the facts", async () => {
  const goal = await seedGoal();
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 200);
  assert.equal(r.body.goalId, goal.id);
  assert.equal(r.body.days, 5);
  assert.equal(r.body.availableHours, 7.5);
  assert.equal(r.body.goalVersion, goal.updatedAt.toISOString());
  assert.match(r.body.previewId, /^[0-9a-f-]{36}$/);
  assert.match(r.body.generatedPlan, /^Day 1:/);
  assert.equal(stub.calls, 1);
  const [system, user] = stub.lastMessages;
  assert.equal(system.role, "system");
  assert.match(user.content, /Hooks, Routing, Redux/);
  assert.match(user.content, /Number of days: 5/);
  assert.match(user.content, /Total available hours: 7.5/);
  assert.match(user.content, /Current proficiency: Beginner/);
});

test("deadline today -> one-day plan", async () => {
  const goal = await seedGoal({ deadline: addUtcDays(NOW, 0) });
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 200);
  assert.equal(r.body.days, 1);
  assert.equal(r.body.availableHours, 1.5);
});

test("past deadline -> 400 and the model is not invoked", async () => {
  const goal = await seedGoal({ deadline: addUtcDays(NOW, -1) });
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /passed/);
  assert.equal(stub.calls, 0);
});

test("over 30 days -> 400 and the model is not invoked", async () => {
  const goal = await seedGoal({ deadline: addUtcDays(NOW, 30) });
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 400);
  assert.equal(stub.calls, 0);
});

test("preview and regenerate create no StudyPlan documents", async () => {
  const goal = await seedGoal();
  assert.equal((await post("/plans/preview", { goalId: goal.id })).status, 200);
  assert.equal((await post("/plans/preview", { goalId: goal.id })).status, 200);
  assert.equal(stub.calls, 2);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm saves one ai plan with the right goalId and does not call the model", async () => {
  const goal = await seedGoal();
  const p = await post("/plans/preview", { goalId: goal.id });
  stub.calls = 0;
  const edited = p.body.generatedPlan + "\nNote: student edit";
  const c = await post("/plans/confirm", {
    goalId: goal.id,
    goalVersion: p.body.goalVersion,
    generatedPlan: edited,
    previewId: p.body.previewId,
  });
  assert.equal(c.status, 201);
  assert.equal(c.body.source, "ai");
  assert.equal(c.body.goalId, goal.id);
  assert.equal(c.body.generatedPlan, edited);
  assert.equal(stub.calls, 0);
  const docs = await StudyPlan.find();
  assert.equal(docs.length, 1);
  assert.equal(docs[0].goalId.toString(), goal.id);
});

test("goal edited after preview -> 409 on confirm, nothing saved", async () => {
  const goal = await seedGoal();
  const p = await post("/plans/preview", { goalId: goal.id });
  await new Promise((r) => setTimeout(r, 10)); // make sure updatedAt moves
  const patch = await fetch(`${base}/goals/${goal.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hoursPerDay: 2 }),
  });
  assert.equal(patch.status, 200);
  const c = await post("/plans/confirm", {
    goalId: goal.id,
    goalVersion: p.body.goalVersion,
    generatedPlan: p.body.generatedPlan,
  });
  assert.equal(c.status, 409);
  assert.match(c.body.error, /new preview/);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("invalid id -> 400, unknown id -> 404 (preview and confirm)", async () => {
  for (const goalId of ["abc", "123456789012", 42, undefined]) {
    assert.equal((await post("/plans/preview", { goalId })).status, 400);
  }
  const unknown = new mongoose.Types.ObjectId().toString();
  assert.equal((await post("/plans/preview", { goalId: unknown })).status, 404);
  const c = await post("/plans/confirm", {
    goalId: unknown,
    goalVersion: NOW.toISOString(),
    generatedPlan: "Day 1: x",
  });
  assert.equal(c.status, 404);
  assert.equal((await post("/plans/confirm", { goalId: "nope", goalVersion: NOW.toISOString(), generatedPlan: "x" })).status, 400);
  assert.equal(stub.calls, 0);
});

test("malformed JSON body -> 400", async () => {
  const r = await post("/plans/preview", "{not json");
  assert.equal(r.status, 400);
});

test("empty model answer -> 502 and no saved plan", async () => {
  const goal = await seedGoal();
  stub.reply = "   \n ";
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 502);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("model error -> 502 and no saved plan", async () => {
  const goal = await seedGoal();
  stub.error = new Error("quota exceeded");
  const r = await post("/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 502);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm rejects blank, oversized and missing-version drafts with 400", async () => {
  const goal = await seedGoal();
  const goalVersion = goal.updatedAt.toISOString();
  const cases = [
    { goalId: goal.id, goalVersion, generatedPlan: "   " },
    { goalId: goal.id, goalVersion, generatedPlan: "x".repeat(50001) },
    { goalId: goal.id, generatedPlan: "Day 1: x" },
    { goalId: goal.id, goalVersion, generatedPlan: "Day 1: x", previewId: "not-a-uuid" },
  ];
  for (const body of cases) assert.equal((await post("/plans/confirm", body)).status, 400);
  // exactly 50,000 characters is allowed
  const ok = await post("/plans/confirm", { goalId: goal.id, goalVersion, generatedPlan: "x".repeat(50000) });
  assert.equal(ok.status, 201);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("confirm revalidates the date window (deadline passed since preview) -> 400", async () => {
  const goal = await seedGoal({ deadline: addUtcDays(NOW, -2) });
  const c = await post("/plans/confirm", {
    goalId: goal.id,
    goalVersion: goal.updatedAt.toISOString(),
    generatedPlan: "Day 1: x",
  });
  assert.equal(c.status, 400);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("bonus: confirming the same previewId twice -> 409, still one plan", async () => {
  const goal = await seedGoal();
  const p = await post("/plans/preview", { goalId: goal.id });
  const body = {
    goalId: goal.id,
    goalVersion: p.body.goalVersion,
    generatedPlan: p.body.generatedPlan,
    previewId: p.body.previewId,
  };
  const [a, b] = await Promise.all([post("/plans/confirm", body), post("/plans/confirm", body)]);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("database error -> 500", async () => {
  const goal = await seedGoal();
  const original = StudyGoal.findById;
  StudyGoal.findById = async () => {
    throw Object.assign(new Error("connection lost"), { name: "MongoNetworkError" });
  };
  try {
    const r = await post("/plans/preview", { goalId: goal.id });
    assert.equal(r.status, 500);
    assert.equal(stub.calls, 0);
  } finally {
    StudyGoal.findById = original;
  }
});

test("manual plans without previewId still save (sparse index)", async () => {
  const goal = await seedGoal();
  for (let i = 0; i < 2; i++) {
    const r = await post("/plans", { goalId: goal.id, title: `Manual ${i}`, tasks: [] });
    assert.equal(r.status, 201);
    assert.equal(r.body.source, "manual");
  }
});

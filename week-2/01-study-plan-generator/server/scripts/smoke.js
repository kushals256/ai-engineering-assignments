// Runs every acceptance scenario against a RUNNING server (npm run dev) with a
// real GEMINI_API_KEY and writes the responses to ../evidence/smoke-<time>.json.
// Usage: npm run smoke   (optional: SMOKE_BASE_URL=http://localhost:8001/api)
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { addUtcDays, toIsoDate } from "../utils/dates.js";
import { reactGoalData } from "../seed/reactGoal.js";

const base = process.env.SMOKE_BASE_URL || `http://localhost:${process.env.PORT || 8001}/api`;
const log = [];

async function call(name, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = res.status === 204 ? null : await res.json();
  log.push({ name, request: { method, path, body }, status: res.status, response: json });
  console.log(`${res.status}  ${name}`);
  return json;
}

const countAiPlans = async () => (await (await fetch(base + "/plans")).json()).filter((p) => p.source === "ai").length;
const now = new Date();
const goal = (overrides) => ({ ...reactGoalData(now), ...overrides, deadline: toIsoDate(overrides?.deadline ?? reactGoalData(now).deadline) });

const react = await call("create seeded React goal", "POST", "/goals", goal());
const before = await countAiPlans();
const preview = await call("preview React goal (expect 200, 5 days, 7.5 h)", "POST", "/plans/preview", { goalId: react._id });
await call("regenerate React goal (expect 200)", "POST", "/plans/preview", { goalId: react._id });
log.push({ name: "ai plans before/after preview+regenerate", before, after: await countAiPlans() });

const today = await call("create goal due today", "POST", "/goals", goal({ subject: "React (due today)", deadline: addUtcDays(now, 0) }));
await call("preview deadline today (expect 200, 1 day)", "POST", "/plans/preview", { goalId: today._id });
const past = await call("create past goal", "POST", "/goals", goal({ subject: "React (past)", deadline: addUtcDays(now, -1) }));
await call("preview past deadline (expect 400)", "POST", "/plans/preview", { goalId: past._id });
const long = await call("create 31-day goal", "POST", "/goals", goal({ subject: "React (31 days)", deadline: addUtcDays(now, 30) }));
await call("preview over 30 days (expect 400)", "POST", "/plans/preview", { goalId: long._id });

if (preview?.generatedPlan) {
  const confirmBody = { goalId: react._id, goalVersion: preview.goalVersion, generatedPlan: preview.generatedPlan, previewId: preview.previewId };
  await call("confirm preview (expect 201, source ai)", "POST", "/plans/confirm", confirmBody);
  await call("confirm same preview again (expect 409)", "POST", "/plans/confirm", confirmBody);
  const p2 = await call("preview again before edit", "POST", "/plans/preview", { goalId: react._id });
  await call("edit goal hoursPerDay", "PATCH", `/goals/${react._id}`, { hoursPerDay: 2 });
  await call("confirm stale preview (expect 409)", "POST", "/plans/confirm", { goalId: react._id, goalVersion: p2.goalVersion, generatedPlan: p2.generatedPlan });
}
await call("preview invalid id (expect 400)", "POST", "/plans/preview", { goalId: "not-an-id" });
await call("preview unknown id (expect 404)", "POST", "/plans/preview", { goalId: "000000000000000000000000" });
log.push({ name: "empty model answer", note: "Cannot be forced against live Gemini; covered by test/plans.api.test.js with a stub model." });

await mkdir(new URL("../../evidence/", import.meta.url), { recursive: true });
const file = new URL(`../../evidence/smoke-${now.toISOString().replace(/[:.]/g, "-")}.json`, import.meta.url);
await writeFile(file, JSON.stringify({ ranAt: now.toISOString(), base, log }, null, 2));
console.log("Saved", fileURLToPath(file));

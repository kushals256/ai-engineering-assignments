import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetSharedHistory } from "../services/arrayMemory.service.js";
import { recordingLlm, start } from "./helpers.js";

let llm, api;
after(() => api?.close());
beforeEach(async () => {
  await api?.close();
  resetSharedHistory();
  llm = recordingLlm();
  api = await start(createApp({ llm }));
});

const roles = (msgs) => msgs.map((m) => m.role);

test("stage 1 stateless: model sees only system + current message", async () => {
  await api.post("/api/tutor/stateless", { prompt: "My preferred language is JavaScript." });
  await api.post("/api/tutor/stateless", { prompt: "Which language do I prefer?" });
  assert.deepEqual(roles(llm.calls[1]), ["system", "user"]);
  assert.ok(!JSON.stringify(llm.calls[1]).includes("JavaScript"));
});

test("stage 2 global array: chat B receives chat A's data (the risk)", async () => {
  await api.post("/api/tutor/array-demo", { prompt: "Chat A: my preferred language is JavaScript." });
  await api.post("/api/tutor/array-demo", { prompt: "Chat B: which language do I prefer?" });
  assert.match(JSON.stringify(llm.calls[1]), /Chat A: my preferred language is JavaScript/);
});

test("stage 3 Map: A recalls JavaScript, B recalls Python, no cross-talk", async () => {
  await api.post("/api/tutor/chat", { conversationId: "chat-a", prompt: "My preferred language is JavaScript." });
  await api.post("/api/tutor/chat", { conversationId: "chat-b", prompt: "My preferred language is Python." });
  const a = await api.post("/api/tutor/chat", { conversationId: "chat-a", prompt: "Which language do I prefer?" });
  const b = await api.post("/api/tutor/chat", { conversationId: "chat-b", prompt: "Which language do I prefer?" });
  assert.equal(a.status, 200);
  assert.equal(a.body.conversationId, "chat-a");
  const aInput = JSON.stringify(llm.calls[2]);
  const bInput = JSON.stringify(llm.calls[3]);
  assert.match(aInput, /JavaScript/);
  assert.ok(!aInput.includes("Python"));
  assert.match(bInput, /Python/);
  assert.ok(!bInput.includes("JavaScript"));
  assert.equal(b.status, 200);
});

test("history is chronological and the current prompt appears exactly once", async () => {
  await api.post("/api/tutor/chat", { conversationId: "c1", prompt: "Explain closures with an example." });
  await api.post("/api/tutor/chat", { conversationId: "c1", prompt: "Simplify the previous example." });
  const input = llm.calls[1];
  assert.deepEqual(roles(input), ["system", "user", "assistant", "user"]);
  assert.equal(input[2].content, "reply to: Explain closures with an example.");
  assert.equal(input.filter((m) => m.content === "Simplify the previous example.").length, 1);
});

test("clearing A empties A and leaves B untouched; reusing the ID starts fresh", async () => {
  await api.post("/api/tutor/chat", { conversationId: "a", prompt: "A1" });
  await api.post("/api/tutor/chat", { conversationId: "b", prompt: "B1" });
  assert.equal((await api.del("/api/tutor/conversations/a")).status, 204);
  await api.post("/api/tutor/chat", { conversationId: "a", prompt: "A2" });
  await api.post("/api/tutor/chat", { conversationId: "b", prompt: "B2" });
  assert.deepEqual(roles(llm.calls[2]), ["system", "user"]);
  assert.deepEqual(llm.calls[3].map((m) => m.content).slice(1), ["B1", "reply to: B1", "B2"]);
});

test("model failure leaves successful-turn history unchanged", async () => {
  await api.post("/api/tutor/chat", { conversationId: "x", prompt: "first" });
  llm.fail = true;
  assert.equal((await api.post("/api/tutor/chat", { conversationId: "x", prompt: "lost" })).status, 502);
  llm.fail = false;
  await api.post("/api/tutor/chat", { conversationId: "x", prompt: "third" });
  assert.deepEqual(llm.calls.at(-1).map((m) => m.content).slice(1), ["first", "reply to: first", "third"]);
});

test("empty model output is a 502 and is not stored", async () => {
  const empty = recordingLlm(() => "  ");
  const s = await start(createApp({ llm: empty }));
  assert.equal((await s.post("/api/tutor/chat", { conversationId: "e", prompt: "hi" })).status, 502);
  await s.close();
});

test("restart (new app instance) loses all Map histories", async () => {
  await api.post("/api/tutor/chat", { conversationId: "r", prompt: "remember me" });
  const fresh = recordingLlm();
  const restarted = await start(createApp({ llm: fresh }));
  await restarted.post("/api/tutor/chat", { conversationId: "r", prompt: "who am I?" });
  await restarted.close();
  assert.deepEqual(roles(fresh.calls[0]), ["system", "user"]);
});

for (const [name, body] of [
  ["missing ID", { prompt: "hi" }],
  ["empty prompt", { conversationId: "ok", prompt: "  " }],
  ["ID with spaces", { conversationId: "bad id", prompt: "hi" }],
  ["ID over 100 chars", { conversationId: "a".repeat(101), prompt: "hi" }],
  ["numeric ID", { conversationId: 5, prompt: "hi" }],
]) {
  test(`400 for ${name}, no model call`, async () => {
    const r = await api.post("/api/tutor/chat", body);
    assert.equal(r.status, 400);
    assert.equal(llm.calls.length, 0);
  });
}

test("400 for invalid ID on delete", async () => {
  assert.equal((await api.del("/api/tutor/conversations/bad%20id")).status, 400);
});

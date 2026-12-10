import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryStore } from "../services/memory.service.js";

test("unseen ID has an empty history", () => {
  assert.deepEqual(createMemoryStore().getHistory("new"), []);
});

test("appendTurn stores user then assistant in order", () => {
  const m = createMemoryStore();
  m.appendTurn("a", "q1", "a1");
  m.appendTurn("a", "q2", "a2");
  assert.deepEqual(m.getHistory("a").map((x) => `${x.role}:${x.content}`), ["user:q1", "assistant:a1", "user:q2", "assistant:a2"]);
});

test("conversations are isolated", () => {
  const m = createMemoryStore();
  m.appendTurn("a", "JavaScript", "ok");
  m.appendTurn("b", "Python", "ok");
  assert.ok(!JSON.stringify(m.getHistory("b")).includes("JavaScript"));
});

test("getHistory returns a copy", () => {
  const m = createMemoryStore();
  m.appendTurn("a", "q", "r");
  m.getHistory("a").push({ role: "user", content: "injected" });
  m.getHistory("a")[0].content = "changed";
  assert.equal(m.getHistory("a").length, 2);
  assert.equal(m.getHistory("a")[0].content, "q");
});

test("clear removes one conversation only", () => {
  const m = createMemoryStore();
  m.appendTurn("a", "q", "r");
  m.appendTurn("b", "q", "r");
  assert.equal(m.clear("a"), true);
  assert.deepEqual(m.getHistory("a"), []);
  assert.equal(m.getHistory("b").length, 2);
  assert.equal(m.size, 1);
});

test("a new store (server restart) has no history", () => {
  const before = createMemoryStore();
  before.appendTurn("a", "q", "r");
  assert.deepEqual(createMemoryStore().getHistory("a"), []);
});

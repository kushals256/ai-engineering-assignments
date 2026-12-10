import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/chatState.js";

let n = 0;
const newId = () => `id-${++n}`;

test("initial state has one chat with its own ID and an empty transcript", () => {
  const s = S.initialState(newId);
  assert.equal(s.order.length, 1);
  assert.deepEqual(s.chats[s.activeId].messages, []);
});

test("new chat gets a new ID and blank transcript, becomes active", () => {
  let s = S.initialState(newId);
  const first = s.activeId;
  s = S.startRequest(s, first, "hello");
  s = S.finishRequest(s, first, "hi");
  s = S.addChat(s, newId());
  assert.notEqual(s.activeId, first);
  assert.deepEqual(s.chats[s.activeId].messages, []);
  assert.equal(s.chats[first].messages.length, 2);
});

test("title comes from the first user message", () => {
  let s = S.initialState(newId);
  s = S.startRequest(s, s.activeId, "Explain JavaScript closures please, with an example");
  assert.equal(s.chats[s.activeId].title, "Explain JavaScript closures please, with");
});

test("switching is blocked while a request is pending", () => {
  let s = S.initialState(newId);
  const a = s.activeId;
  s = S.addChat(s, newId());
  const b = s.activeId;
  s = S.startRequest(s, b, "q");
  assert.equal(S.selectChat(s, a).activeId, b);
  s = S.finishRequest(s, b, "r");
  assert.equal(S.selectChat(s, a).activeId, a);
});

test("reply is appended to the originating chat even if another is active", () => {
  let s = S.initialState(newId);
  const a = s.activeId;
  s = S.startRequest(s, a, "q");
  s = { ...s, activeId: "elsewhere" };
  s = S.finishRequest(s, a, "answer");
  assert.equal(s.chats[a].messages.at(-1).content, "answer");
});

test("failed request shows an error and never adds an assistant message", () => {
  let s = S.initialState(newId);
  const a = s.activeId;
  s = S.startRequest(s, a, "q");
  s = S.failRequest(s, a, "AI service failed");
  assert.equal(s.chats[a].error, "AI service failed");
  assert.ok(s.chats[a].messages.every((m) => m.role !== "assistant"));
  assert.equal(s.chats[a].messages[0].failed, true);
  assert.equal(s.pendingId, null);
});

test("state updates are immutable", () => {
  const s = S.initialState(newId);
  const next = S.startRequest(s, s.activeId, "q");
  assert.equal(s.chats[s.activeId].messages.length, 0);
  assert.notEqual(next.chats, s.chats);
});

test("removing the last chat creates a fresh one; server conversations merge lazily", () => {
  let s = S.initialState(newId);
  s = S.removeChat(s, s.activeId, newId);
  assert.equal(s.order.length, 1);
  s = S.mergeServerConversations(s, [{ id: "srv-1", title: "Saved chat", updatedAt: "x" }]);
  assert.equal(s.chats["srv-1"].loaded, false);
  s = S.setLoadedMessages(s, "srv-1", [{ role: "user", content: "hi" }]);
  assert.equal(s.chats["srv-1"].loaded, true);
});

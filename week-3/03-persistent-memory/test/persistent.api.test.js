import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { createApp } from "../app.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { recordingLlm, start } from "./helpers.js";

const URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/week3-tutor-test";
let llm, api;

before(async () => {
  await connectDB(URI);
  await Message.syncIndexes();
});
beforeEach(async () => {
  await api?.close();
  await Promise.all([Conversation.deleteMany({}), Message.deleteMany({})]);
  llm = recordingLlm();
  api = await start(createApp({ llm }));
});
after(async () => {
  await api?.close();
  if (mongoose.connection.readyState !== 1) await connectDB(URI);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const chat = (conversationId, prompt) => api.post("/api/tutor/chat", { conversationId, prompt });

test("fresh ID: one conversation and two messages", async () => {
  const r = await chat("chat-1", "I am a beginner learning closures. Explain with a small example.");
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body), ["conversationId", "response"]);
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 2);
});

test("second turn: same metadata, four messages, original title kept, updatedAt bumped", async () => {
  await chat("chat-1", "First question about closures");
  const first = await Conversation.findById("chat-1").lean();
  await new Promise((r) => setTimeout(r, 15));
  await chat("chat-1", "Second question");
  const second = await Conversation.findById("chat-1").lean();
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 4);
  assert.equal(second.title, "First question about closures");
  assert.equal(second.createdAt.getTime(), first.createdAt.getTime());
  assert.ok(second.updatedAt > first.updatedAt);
  // history was sent to the model in order, current prompt once
  assert.deepEqual(llm.calls[1].map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.equal(llm.calls[1].filter((m) => m.content === "Second question").length, 1);
});

test("title is truncated to 100 characters", async () => {
  await chat("long", "x".repeat(300));
  assert.equal((await Conversation.findById("long")).title.length, 100);
});

test("restart (new app instance) still uses stored history", async () => {
  await chat("r1", "My preferred language is JavaScript.");
  await api.close();
  const fresh = recordingLlm();
  api = await start(createApp({ llm: fresh }));
  await chat("r1", "Which language do I prefer?");
  assert.match(JSON.stringify(fresh.calls[0]), /My preferred language is JavaScript/);
});

test("different ID gets no messages from the first conversation", async () => {
  await chat("a", "My preferred language is JavaScript.");
  await chat("b", "Which language do I prefer?");
  assert.deepEqual(llm.calls[1].map((m) => m.role), ["system", "user"]);
});

test("list: id/title/updatedAt, most recent first", async () => {
  await chat("older", "older chat");
  await new Promise((r) => setTimeout(r, 15));
  await chat("newer", "newer chat");
  await new Promise((r) => setTimeout(r, 15));
  await chat("older", "activity again");
  const r = await api.get("/api/conversations");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.map((c) => c.id), ["older", "newer"]);
  assert.deepEqual(Object.keys(r.body[0]).sort(), ["id", "title", "updatedAt"]);
  assert.equal(r.body[0].title, "older chat");
  assert.equal(llm.calls.length, 3, "GET routes never call the model");
});

test("messages: chronological; equal timestamps ordered by _id; 404 unknown; 400 invalid", async () => {
  await chat("m", "q1");
  await chat("m", "q2");
  const r = await api.get("/api/conversations/m/messages");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.messages.map((m) => m.content), ["q1", "reply to: q1", "q2", "reply to: q2"]);
  assert.deepEqual(Object.keys(r.body.messages[0]), ["role", "content"]);
  // both messages of a turn share createdAt, so order depends on _id
  const docs = await Message.find({ conversationId: "m" }).lean();
  assert.equal(docs[0].createdAt.getTime(), docs[1].createdAt.getTime());
  assert.equal((await api.get("/api/conversations/nope/messages")).status, 404);
  assert.equal((await api.get("/api/conversations/bad%20id/messages")).status, 400);
});

test("provider failure writes nothing", async () => {
  await chat("p", "ok");
  llm.fail = true;
  assert.equal((await chat("p", "will fail")).status, 502);
  assert.equal((await chat("p-new", "will fail")).status, 502);
  assert.equal(await Message.countDocuments(), 2);
  assert.equal(await Conversation.countDocuments(), 1);
});

test("invalid input: 400 and no model call", async () => {
  assert.equal((await chat("", "hi")).status, 400);
  assert.equal((await chat("ok", " ")).status, 400);
  assert.equal(llm.calls.length, 0);
});

test("delete removes conversation and its messages only", async () => {
  await chat("d1", "a");
  await chat("d2", "b");
  assert.equal((await api.del("/api/tutor/conversations/d1")).status, 204);
  assert.equal(await Message.countDocuments({ conversationId: "d1" }), 0);
  assert.equal(await Message.countDocuments({ conversationId: "d2" }), 2);
});

test("database unavailable: controlled 500, no false success", async () => {
  await mongoose.disconnect();
  try {
    assert.equal((await chat("down", "hi")).status, 500);
    assert.equal(llm.calls.length, 0, "history read fails before the model is called");
    assert.equal((await api.get("/api/conversations")).status, 500);
  } finally {
    await connectDB(URI);
  }
});

test("save failure after a successful model call returns 500, not success", async () => {
  const failingHistory = { getHistory: async () => [], saveTurn: async () => { throw new Error("write failed"); } };
  const s = await start(createApp({ llm, history: failingHistory }));
  assert.equal((await s.post("/api/tutor/chat", { conversationId: "w", prompt: "hi" })).status, 500);
  await s.close();
});

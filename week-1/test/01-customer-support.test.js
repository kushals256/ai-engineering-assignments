import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../01-customer-support/app.js";
import { startApp } from "./helpers.js";

let calls = [];
let reply = "Dear Rahul, damaged products are eligible for replacement after verification.";
let client;
before(async () => {
  client = await startApp(createApp({
    generateReply: async (input) => {
      calls.push(input);
      if (reply instanceof Error) throw reply;
      return reply;
    },
  }));
});
after(() => client.close());

const valid = { customerName: "Rahul", complaint: "I received a damaged product yesterday.", tone: "professional" };

test("returns only the generated text in response", async () => {
  calls = [];
  const r = await client.post("/support/reply", valid);
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body), ["response"]);
  assert.equal(calls.length, 1);
});

test("prompt contains all four policies, the tone and a delimited complaint", async () => {
  calls = [];
  await client.post("/support/reply", { ...valid, tone: "Apologetic" });
  const { prompt, systemInstruction } = calls[0];
  for (const p of ["seven days of delivery", "five to seven business days", "replacement after verification", "only before shipment"]) {
    assert.ok(prompt.includes(p), p);
  }
  assert.match(prompt, /REQUESTED TONE\napologetic/);
  assert.match(prompt, /<complaint>\nI received a damaged product yesterday.\n<\/complaint>/);
  assert.match(systemInstruction, /Never invent policies/);
});

for (const [name, body] of [
  ["empty complaint", { ...valid, complaint: "   " }],
  ["missing customerName", { complaint: "x", tone: "friendly" }],
  ["unsupported tone", { ...valid, tone: "angry" }],
  ["non-string complaint", { ...valid, complaint: 42 }],
]) {
  test(`400 for ${name} and the model is never called`, async () => {
    calls = [];
    const r = await client.post("/support/reply", body);
    assert.equal(r.status, 400);
    assert.equal(calls.length, 0);
  });
}

test("400 for malformed JSON", async () => {
  const r = await client.post("/support/reply", "{bad", true);
  assert.equal(r.status, 400);
});

test("502 when Gemini fails or returns empty text", async () => {
  reply = new Error("network down");
  assert.equal((await client.post("/support/reply", valid)).status, 502);
  reply = "   ";
  assert.equal((await client.post("/support/reply", valid)).status, 502);
  reply = "ok";
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { getUniversityInformation } from "../04-university-helpdesk/lookup.js";
import { universityInfoTool } from "../04-university-helpdesk/tools.js";
import { createHelpdeskAgent, HELPDESK_SYSTEM_PROMPT } from "../04-university-helpdesk/agent.js";
import { createApp } from "../04-university-helpdesk/app.js";
import { ScriptedChatModel, toolCall, toolCalls, startApp } from "./helpers.js";

test("lookup normalizes case, spaces and common aliases", () => {
  assert.equal(getUniversityInformation("  LIBRARY ").information, "The library is open from 8 AM to 10 PM.");
  assert.equal(getUniversityInformation("exams").topic, "examination");
  assert.equal(getUniversityInformation("fee").information, "The semester fee payment deadline is December 5.");
});

test("unknown topic returns a not-found result", () => {
  const r = getUniversityInformation("hostel wifi password");
  assert.equal(r.found, false);
  assert.ok(r.availableTopics.includes("attendance"));
});

test("tool validates input with Zod", async () => {
  assert.match(await universityInfoTool.invoke({ topic: "attendance" }), /75%/);
  await assert.rejects(() => universityInfoTool.invoke({ topic: 42 }));
});

test("system prompt does not contain the policies (agent must use the tool)", () => {
  for (const fact of ["75%", "December 5", "8 AM", "10%"]) assert.ok(!HELPDESK_SYSTEM_PROMPT.includes(fact), fact);
});

async function ask(prompt, steps) {
  const llm = new ScriptedChatModel(steps);
  const c = await startApp(createApp({ agent: createHelpdeskAgent({ llm }) }));
  const r = await c.post("/helpdesk/chat", { prompt });
  await c.close();
  return { r, llm };
}

test("agent executes the tool and the model sees the real policy", async () => {
  const { r, llm } = await ask("Is 70% attendance enough?", [toolCall("get_university_information", { topic: "attendance" }), "No, 70% is below the required 75%."]);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { response: "No, 70% is below the required 75%." });
  const toolMsg = llm.calls[1].find((m) => m.getType() === "tool");
  assert.match(toolMsg.content, /minimum attendance of 75%/);
});

test("multi-topic question: two tool executions", async () => {
  const { llm } = await ask("When are exams and fees due?", [
    toolCalls([["get_university_information", { topic: "examination" }], ["get_university_information", { topic: "fees" }]]),
    "Exams start December 15; fees are due December 5.",
  ]);
  const toolMsgs = llm.calls[1].filter((m) => m.getType() === "tool").map((m) => m.content).join(" ");
  assert.match(toolMsgs, /December 15/);
  assert.match(toolMsgs, /December 5/);
});

test("400 for missing prompt; 502 for model failure or empty answer", async () => {
  assert.equal((await ask("", [])).r.status, 400);
  assert.equal((await ask("hi", [new Error("x")])).r.status, 502);
  assert.equal((await ask("hi", [""])).r.status, 502);
});

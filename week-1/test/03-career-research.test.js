import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../03-career-research/app.js";
import { createCareerAgent } from "../03-career-research/agent.js";
import { ScriptedChatModel, toolCall, fakeSearchTool, startApp } from "./helpers.js";

const profile = { targetRole: "Backend Developer", currentSkills: ["JavaScript", "Node.js"], experienceLevel: "Fresher", location: "India" };
const results = { query: "q", results: [{ url: "https://example.com/jobs/backend", title: "Backend jobs", content: "Node.js, SQL, Docker" }] };

async function run(body, steps, search = fakeSearchTool(results)) {
  const llm = new ScriptedChatModel(steps);
  const c = await startApp(createApp({ agent: createCareerAgent({ llm, searchTool: search }) }));
  const r = await c.post("/career/analyze", body);
  await c.close();
  return { r, llm, search };
}

test("agent searches, then only the final text is returned", async () => {
  const { r, search, llm } = await run(profile, [
    toolCall("tavily_search", { query: "backend developer fresher requirements India 2026" }),
    "1. Current market requirements ... Sources: https://example.com/jobs/backend",
  ]);
  assert.equal(r.status, 200);
  assert.equal(search.calls.length, 1);
  assert.ok(!r.body.response.includes("Note:"), r.body.response);
  // the profile reaches the model as context
  assert.match(llm.calls[0].map((m) => m.content).join("\n"), /Current skills: JavaScript, Node.js/);
});

test("links that search never returned are flagged as unverified", async () => {
  const { r } = await run(profile, [toolCall("tavily_search", { query: "x" }), "See https://made-up.example.org/job"]);
  assert.match(r.body.response, /not returned by the search tool.*made-up\.example\.org/);
});

test("search failure is disclosed", async () => {
  const failing = fakeSearchTool({ error: "Tavily request failed" });
  const { r } = await run(profile, [toolCall("tavily_search", { query: "x" }), "I could not retrieve current postings."], failing);
  assert.equal(r.status, 200);
  assert.match(r.body.response, /search failed or returned no results/);
});

test("answer without any search is disclosed", async () => {
  const { r } = await run(profile, ["Generic advice"]);
  assert.match(r.body.response, /no web search was performed/);
});

test("empty skills array is allowed and described as beginner; weeksAvailable bonus", async () => {
  const { r, llm } = await run({ ...profile, targetRole: "AI Engineer", currentSkills: [], weeksAvailable: 6 }, [toolCall("tavily_search", { query: "x" }), "plan"]);
  assert.equal(r.status, 200);
  const sent = llm.calls[0].map((m) => m.content).join("\n");
  assert.match(sent, /none yet \(treat as a complete beginner\)/);
  assert.match(sent, /6-week roadmap/);
});

for (const [name, body] of [
  ["missing target role", { ...profile, targetRole: undefined }],
  ["skills not an array", { ...profile, currentSkills: "JavaScript" }],
  ["skills with a number", { ...profile, currentSkills: ["JS", 3] }],
  ["blank location", { ...profile, location: " " }],
  ["weeksAvailable out of range", { ...profile, weeksAvailable: 40 }],
]) {
  test(`400 for ${name}, no model call`, async () => {
    const { r, llm } = await run(body, []);
    assert.equal(r.status, 400);
    assert.equal(llm.calls.length, 0);
  });
}

test("502 when the model fails", async () => {
  const { r } = await run(profile, [new Error("boom")]);
  assert.equal(r.status, 502);
});

test("links wrapped in citation marks or backticks still match retrieved URLs", async () => {
  const { r } = await run(profile, [toolCall("tavily_search", { query: "x" }), "Source: 【https://example.com/jobs/backend】 and `https://example.com/jobs/backend`"]);
  assert.ok(!r.body.response.includes("unverified"), r.body.response);
});

test("a cited link without the retrieved page's query string is not flagged", async () => {
  const search = fakeSearchTool({ results: [{ url: "https://jobs.example.com/post/42?referral=similar", content: "Node.js" }] });
  const { r } = await run(profile, [toolCall("tavily_search", { query: "x" }), "See https://jobs.example.com/post/42"], search);
  assert.ok(!r.body.response.includes("unverified"), r.body.response);
});

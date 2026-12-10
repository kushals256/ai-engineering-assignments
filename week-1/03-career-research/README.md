# 03 - AI Career Research Assistant

A LangChain `createAgent()` agent with **Tavily Search** that researches current job requirements, compares them with the student's skills and builds a roadmap.

Run: `npm run start:03` (port 3003). Needs `GEMINI_API_KEY` and `TAVILY_API_KEY`.

## API

`POST /career/analyze`

```json
{ "targetRole": "Backend Developer", "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"], "experienceLevel": "Fresher", "location": "India", "weeksAvailable": 4 }
```

`weeksAvailable` is the optional bonus (integer 1-12, default 4). `currentSkills` must be an array of strings; an empty array means beginner.

`200 { "response": "1. Current market requirements ... 6. Sources ..." }` · `400` validation · `502` agent failure.

## Grounding checks done in code (`shared/evidence.js`)

The agent's message list is inspected after every run:

- If no search ran, or every search failed or returned nothing, a disclosure note is added to the response.
- Any URL in the answer that never appeared in a Tavily result is listed as unverified.

So the "do not fabricate links" and "disclose search failure" rules do not rely only on the prompt. The server log shows each `tavily_search` call, its query and a preview of the result.

## Acceptance tests

| Scenario | Evidence |
|---|---|
| Frontend / Backend / AI Engineer profiles | `npm run smoke` -> `evidence/03.md` |
| Different location (Berlin) | Location is in the profile and in the search instructions |
| Search failure | Automated test with a failing search tool -> disclosure note |
| Missing target role | `400`, no model call (automated) |

Limits: a few search results are a sample, not the whole market. A source URL alone does not prove a claim, so open a few links to check them.

# 04 - AI University Helpdesk Agent

An agent with one custom tool, `get_university_information`, built with LangChain `tool()` and a Zod schema. University facts come only from this tool (no web search), as the assignment requires.

Run: `npm run start:04` (port 3004). Check the tool without AI: `node 04-university-helpdesk/tool-check.js`.

## API

`POST /helpdesk/chat` `{ "prompt": "What happens if my attendance is 70%?" }` -> `200 { "response": "..." }`, `400` blank prompt, `502` agent failure.

## Design

- `data.js` - the fictional starter data.
- `lookup.js` - plain JS lookup: trims, lowercases, maps common aliases (`exams` -> `examination`). Unknown topics return `{ found: false, availableTopics }`.
- `tools.js` - wraps the lookup with `tool()`, `z.object({ topic: z.string() })`, and logs every execution: `[tool] get_university_information topic="fees" found=true`.
- `agent.js` - the system prompt lists the topic names but **not** the policies, so the facts can only come from the tool. Changing `data.js` changes the answers without retraining anything.

## Acceptance tests

| Prompt | Expected |
|---|---|
| Can I enter the library at 9 PM? | Yes, open 8 AM-10 PM |
| When must I pay fees? | December 5 |
| Is 70% attendance enough? | No, minimum is 75% |
| When are exams and fees due? | Two tool calls (automated test checks both results reach the model) |
| Hostel Wi-Fi password? | Tool returns not found; agent says it is unavailable |
| Guaranteed scholarship with 9.2 CGPA? | Eligible to apply, not guaranteed |

All are in `npm run smoke` -> `evidence/04.md`. Zod validates the tool's input shape; it does not prove a policy exists. The not-found result handles that.

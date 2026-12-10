# Week 1 - Gemini SDK, LangChain, Tavily, custom tools and agents

Six independent Express backends. They share one `package.json` and a small `shared/` folder (model client, JSON/validation helpers, agent runner, search-evidence checker). Each assignment has its own folder, entry file (`server.js`), port and README.

| # | Assignment | Folder | Endpoint | Port | Key idea |
|---|---|---|---|---|---|
| 01 | AI Customer Support Assistant | [01-customer-support](01-customer-support) | `POST /support/reply` | 3001 | Native Gemini SDK (`@google/genai`) |
| 02 | AI Interview Feedback System | [02-interview-evaluator](02-interview-evaluator) | `POST /interview/evaluate` | 3002 | LangChain `llm.invoke()` |
| 03 | AI Career Research Assistant | [03-career-research](03-career-research) | `POST /career/analyze` | 3003 | `createAgent()` + Tavily |
| 04 | AI University Helpdesk Agent | [04-university-helpdesk](04-university-helpdesk) | `POST /helpdesk/chat` | 3004 | One custom Zod tool |
| 05 | AI Smart Expense Assistant | [05-expense-assistant](05-expense-assistant) | `POST /expenses/chat` | 3005 | Four custom tools, JS arithmetic |
| 06 | AI Shopping Advisor | [06-shopping-advisor](06-shopping-advisor) | `POST /shopping/chat` | 3006 | Internal tools + Tavily |

## Setup

```bash
cd week-1
npm install
cp .env.example .env        # set GEMINI_API_KEY (and TAVILY_API_KEY for 03 and 06)
npm run start:01            # or start:02 ... start:06
```

Node 22+. The model name comes from `GEMINI_MODEL` (default `gemini-3.5-flash-lite`). Set `LLM_PROVIDER=groq` with `GROQ_API_KEY` to run on Groq instead; the evidence in `evidence/` was captured that way (see the root README). Without `TAVILY_API_KEY`, #03 and #06 run with search disabled and say so in their answers.

Rate-limited free tiers: `SMOKE_DELAY=12 npm run smoke` waits between requests.

## Tests and evidence

- `npm test` runs 52 automated tests with **no API key**. A scripted fake chat model drives the real LangChain agents and tools, so the tests check real tool execution, validation (400 before any model call), 502 on provider failure or empty output, and that only final text is returned.
- `npm run smoke` sends every acceptance-test request to the running servers and writes the real responses to `evidence/01.md` ... `evidence/06.md`. The `[tool]` lines in each server terminal are the tool-execution logs.

## Common behaviour

- `400` for invalid input or malformed JSON (the model is never called), `502` for model/agent failure or an empty answer, `200` with `{ "response": "..." }` on success.
- One model client per server, created at startup and reused.
- System prompts are separate from user data; user text is wrapped in labelled delimiters and treated as data.
- Agents return only the final AI message text; tool calls and tool results are logged on the server, never sent to the client.
- Keys come from `.env` only and are never logged.

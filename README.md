# AI Engineering - Assignments (SST)

Submission repository for the AI Engineering course at Scaler School of Technology. Assignments from the [course repo](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments) are organized by week. Every assignment has its own folder, README, `.env.example` and automated tests.

| Week | Topics | Assignments |
|---|---|---|
| [Week 1](week-1) | Gemini SDK, LangChain, Tavily, custom tools, agents | 01 Customer Support · 02 Interview Evaluator · 03 Career Research · 04 University Helpdesk · 05 Expense Assistant · 06 Shopping Advisor |
| [Week 2](week-2) | MERN + AI, dynamic prompts, MongoDB persistence | 01 Study Plan Generator (StudyPilot) · 02 Interview Prep Workspace · 03 Project Review Dashboard |
| [Week 3](week-3) | Stateless LLMs, conversation IDs, Map memory, React chat state, MongoDB memory | 01 Memory Tutor · 02 Multi-Chat UI · 03 Persistent History |

## Requirements

- Node.js 22+
- An LLM API key: Gemini (`GEMINI_API_KEY`) or Groq (`GROQ_API_KEY`)
- A Tavily key (`TAVILY_API_KEY`) for Week 1 #03 and #06
- MongoDB for Weeks 2 and 3 (local `mongod` or Atlas)

Copy each `.env.example` to `.env`.

### Model provider

Every server uses LangChain chat models behind one small service, so the provider is configuration, not code:

| Setting | Provider |
|---|---|
| `LLM_PROVIDER=gemini` (default) | Google Gemini via `ChatGoogle` (`GEMINI_API_KEY`, `GEMINI_MODEL`); Week 1 #01 uses the native `@google/genai` SDK |
| `LLM_PROVIDER=groq` | Groq via `ChatGroq` (`GROQ_API_KEY`, `GROQ_MODEL`, default `openai/gpt-oss-120b`) |

Prompts, tools, validation and storage are identical for both. The Groq client retries per-minute rate limits with backoff.

Web search (Week 1 #03 and #06) uses Tavily (`TAVILY_API_KEY`).

## Tests

| Package | Tests |
|---|---|
| `week-1` | 55 |
| `week-2/01-study-plan-generator/server` | 23 |
| `week-2/02-interview-prep/server` | 17 |
| `week-2/03-project-reviewer/server` | 18 |
| `week-3/01-memory-tutor` | 20 |
| `week-3/02-multi-chat-ui` | 8 |
| `week-3/03-persistent-memory` | 12 |

Run `npm test` in any of these. The tests use stub or scripted models, so they need no API key. They check validation, status codes, tool execution, memory isolation and database writes. Week 2 and Week 3 #03 need a local MongoDB.

## Evidence

All live evidence was produced with Google Gemini (`gemini-3.5-flash-lite`): LangChain `ChatGoogle` in every app, and the native Google Gen AI SDK (`@google/genai`) in Week 1 #01. Web search in Week 1 #03 and #06 uses Tavily.

Every assignment folder has an `evidence/` folder with live responses for all acceptance-test requests, server logs showing tool execution, and `npm test` output:

- Week 1: `week-1/evidence/01.md` ... `06.md` and `server-0N.log` (re-run: start the servers, then `npm run smoke`)
- Week 2: `evidence/` in each assignment (re-run: `npm run smoke` in `server/`)
- Week 2 and Week 3 #02: `evidence/screenshots/` with the React pages in use
- Week 3: `evidence/*-live.txt`, showing the exact model input at every step and the replies (re-run: `npm run trace`)

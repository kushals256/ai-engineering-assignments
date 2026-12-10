# AI Engineering - Assignments (SST)

Submission repository for the AI Engineering course at Scaler School of Technology. Assignments from the [course repo](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments) are organized by week. Every assignment has its own folder, README, `.env.example` and automated tests.

| Week | Topics | Assignments |
|---|---|---|
| [Week 1](week-1) | Gemini SDK, LangChain, Tavily, custom tools, agents | 01 Customer Support · 02 Interview Evaluator · 03 Career Research · 04 University Helpdesk · 05 Expense Assistant · 06 Shopping Advisor |
| [Week 2](week-2) | MERN + AI, dynamic prompts, MongoDB persistence | 01 Study Plan Generator (StudyPilot) · 02 Interview Prep Workspace · 03 Project Review Dashboard |
| [Week 3](week-3) | Stateless LLMs, conversation IDs, Map memory, React chat state, MongoDB memory | 01 Memory Tutor · 02 Multi-Chat UI · 03 Persistent History |

## Requirements

- Node.js 22+
- A Gemini API key (`GEMINI_API_KEY`), and a Tavily key for Week 1 #03 and #06
- MongoDB for Weeks 2 and 3 (local `mongod` or Atlas)

Copy each `.env.example` to `.env`.

### Model provider

The code is written for Gemini (`ChatGoogle`, and the native `@google/genai` SDK in Week 1 #01), as taught in class. Every server can also run on Groq: set `LLM_PROVIDER=groq`, `GROQ_API_KEY` and `GROQ_MODEL` (default `openai/gpt-oss-120b`). Gemini stays the default.

**The live evidence in this repo was captured with Groq (`openai/gpt-oss-120b`), because no Gemini key was available.** Prompts, tools, validation and storage are identical for both providers. In Week 1 #01 the Groq path sends the same prompts through LangChain `ChatGroq` instead of the Gemini SDK. Groq's free tier allows about 8,000 tokens per minute, so the Groq client retries per-minute rate limits with backoff.

Tavily: no Tavily key was available for the evidence run. Week 1 #03 and #06 still run without one: search is disabled, and the answers say that market claims and online prices could not be verified. Add `TAVILY_API_KEY` to enable real search. `.env` files are git-ignored and no keys are committed.

## Tests

| Package | Tests |
|---|---|
| `week-1` | 52 |
| `week-2/01-study-plan-generator/server` | 23 |
| `week-2/02-interview-prep/server` | 17 |
| `week-2/03-project-reviewer/server` | 18 |
| `week-3/01-memory-tutor` | 20 |
| `week-3/02-multi-chat-ui` | 8 |
| `week-3/03-persistent-memory` | 12 |

Run `npm test` in any of these. The tests use stub or scripted models, so they need no API key. They check validation, status codes, tool execution, memory isolation and database writes. Week 2 and Week 3 #03 need a local MongoDB.

## Evidence of real model calls

Real Gemini and Tavily output is not faked anywhere in this repo. With keys in `.env`, each assignment has a script that runs its acceptance-test requests and saves the actual responses:

- Week 1: start the servers, then `npm run smoke` -> `week-1/evidence/01.md` ... `06.md`
- Week 2: `npm run smoke` in each `server/` -> `evidence/`
- Week 3: `npm run trace` in `01-memory-tutor` and `03-persistent-memory` -> model input traces with real replies

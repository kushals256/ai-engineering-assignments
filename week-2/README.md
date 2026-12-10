# Week 2 - Full-stack AI applications (MERN + LangChain)

| # | Assignment | Folder | Server | Client |
|---|---|---|---|---|
| 01 | Personalized AI Study Plan Generator (StudyPilot extension) | [01-study-plan-generator](01-study-plan-generator) | 8001 | 5173 |
| 02 | AI Interview Preparation Workspace | [02-interview-prep](02-interview-prep) | 8002 | 5174 |
| 03 | AI Project Submission Review Dashboard | [03-project-reviewer](03-project-reviewer) | 8003 | 5175 |

Each folder has `server/` (Express 5, Mongoose, LangChain `ChatGoogle`) and `client/` (React 19 + Vite), plus its own README with setup, API contract, acceptance-test table and the model-vs-code explanation.

```bash
cd week-2/<folder>/server && npm install && cp .env.example .env && npm run seed && npm run dev
cd week-2/<folder>/client && npm install && npm run dev
```

- `npm test` in each `server/` runs the API tests against a local MongoDB with a stub model. No API key is needed, and the test database is dropped afterwards.
- `npm run smoke` (with the server running and a real key) sends every acceptance request and saves the real responses to `evidence/`.

Shared design: validation and business rules (dates, IDs, state transitions, approval) are enforced in JavaScript and MongoDB before or after the model call. The model only writes text. A failed or empty model call returns `502` and never creates a document.

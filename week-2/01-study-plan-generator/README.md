# Week 2 / 01: Personalized AI Study Plan Generator (StudyPilot extension)

This builds on the class StudyPilot app (React + Vite, Express 5, Mongoose, LangChain `ChatGoogle`). The old "generate and save in one click" endpoint is now two steps:

1. **Preview**: the server loads the goal from MongoDB, works out the days and hours in JavaScript, asks Gemini for a day-wise plan and returns the text. Nothing gets saved.
2. **Confirm**: the student reviews the draft (and can edit it), then saves it. The server checks the goal again and stores a `StudyPlan` with `source: "ai"`. Gemini is not called on this step.

## Setup

```bash
cd server
cp .env.example .env      # set MONGO_URI and GEMINI_API_KEY (GEMINI_MODEL is optional)
npm install
npm run seed              # creates the React goal (Hooks, Routing, Redux; due today + 4 days UTC; 1.5 h/day; Beginner)
npm run dev               # API on http://localhost:8001

cd ../client
npm install
npm run dev               # http://localhost:5173, /api is proxied to :8001
```

`npm test` (in `server/`) runs without an API key. It uses a stub model and a local MongoDB (`MONGO_URI_TEST`, default `mongodb://127.0.0.1:27017/study-plan-generator-test`). The test database is dropped at the end.

`npm run smoke` runs every acceptance request against the running server and real Gemini, then writes the responses to `evidence/`.

## API

### `POST /api/plans/preview`

```json
{ "goalId": "6b1a71c49a073a98f1ec09d9" }
```

200:

```json
{
  "goalId": "6b1a71c49a073a98f1ec09d9",
  "days": 5,
  "availableHours": 7.5,
  "goalVersion": "2026-12-10T09:32:52.255Z",
  "previewId": "0f1c6c1e-6a39-4d55-9a53-2b8f7c1c9e11",
  "generatedPlan": "Day 1: ..."
}
```

`goalVersion` is the goal's `updatedAt`. `previewId` is a random UUID that is used for duplicate protection (the bonus). This endpoint never writes to the database.

### `POST /api/plans/confirm`

```json
{
  "goalId": "6b1a71c49a073a98f1ec09d9",
  "goalVersion": "2026-12-10T09:32:52.255Z",
  "generatedPlan": "Day 1: ... (text the student approved, possibly edited)",
  "previewId": "0f1c6c1e-6a39-4d55-9a53-2b8f7c1c9e11"
}
```

201: the saved `StudyPlan` (`source: "ai"`, `goalId`, `generatedPlan`, `title: "AI Study Plan: <subject>"`, `tasks: []`). The saved text is a draft the student approved and may have edited, so it is not guaranteed to be the model's exact output. `previewId` is optional, but the UI always sends it.

### Status codes (both endpoints)

| Code | When |
| --- | --- |
| 400 | Malformed JSON, `goalId` not a 24-hex ObjectId, past deadline, more than 30 days. On confirm also: missing/invalid `goalVersion`, blank `generatedPlan`, `generatedPlan` over 50,000 chars, bad `previewId` |
| 404 | Goal does not exist |
| 409 | Confirm only: goal edited since preview (`goalVersion` mismatch), or the same `previewId` was already saved |
| 502 | Preview only: model threw, returned empty text, or returned more than 50,000 chars |
| 500 | Database error |

Removed: `POST /api/plans/generate`. Preview + confirm replace it, so there is no longer a route that saves model output without the student seeing it first.

Duplicate confirm: I chose **409** over "200 with the existing plan". `previewId` has a unique sparse index on `StudyPlan`, so if two confirms race, MongoDB rejects the second one. Manual plans have no `previewId`, so the index ignores them.

## Where things live (server)

- `utils/dates.js`: pure date helpers (`inclusiveUtcDays`, `checkPlanWindow`, `availableHours`), unit tested in `test/dates.test.js`
- `prompts/GoalPrompt.js`: system prompt, plus a user prompt that puts the goal inside `<student_goal>` tags and passes the calculated days and hours
- `services/llm.service.js`: `createLlm()` (built once in `index.js`; model comes from `GEMINI_MODEL`) and `extractText()`
- `services/planner.service.js`: one model call that returns text. It never touches the DB
- `controllers/aiPlans.js`: preview and confirm handlers
- `app.js`: `createApp({ llm, now })`. No DB connection, no `listen`, no API key needed. `index.js` connects and listens
- `seed/reactGoal.js` + `scripts/seed.js`: the synthetic React goal

Client: `client/src/components/AiPlanPanel.jsx` on the Plans page. It has Preview / Regenerate / Confirm buttons, loading and error messages, and an editable preview. Switching goals clears the preview. If the goal changed after the preview, Confirm is disabled.

## What the model does vs what code/DB enforce

The model writes the plan text: how topics are spread over the days, the exercises, the revision. That is all it does.

JavaScript and MongoDB handle everything that has to be true:

- The days and hours are calculated in `utils/dates.js` from the goal stored in MongoDB. Hours or deadlines sent by the client are ignored.
- Past deadlines and windows over 30 days are rejected **before** the model is called.
- Confirm checks that the goal is unchanged (`updatedAt`), checks the date window again, checks text length, and saves. It does not call the model.
- Preview cannot write to the database, because that code path has no write in it.
- Duplicate saves are blocked by the unique `previewId` index.

**Why a prompt instruction alone can't enforce a hard constraint:** the prompt says "exactly N days, at most X hours per day", but the model is probabilistic. It can miscount, round, add a "Day 6", or ignore the rule because of something in the goal text, and nothing stops it from returning output that breaks the rule. The prompt also has no control over the rest of the app. It cannot stop a request from saving to the DB, cannot reject a past deadline before the API call is paid for, and cannot detect that the goal was edited between preview and confirm. So the prompt is guidance that makes good output more likely. The guarantees come from code that runs before and after the model and always behaves the same way. That is also why the time allocations in a generated plan still need a manual check.

## Acceptance tests

All of these are in `server/test/plans.api.test.js` (stub model + local MongoDB) and `server/test/dates.test.js`. Result: 23/23 passing (`evidence/test-output.txt`).

| Scenario | Expected | How it is handled / tested |
| --- | --- | --- |
| React goal, due today + 4, 1.5 h/day | 5 days, 7.5 h | `inclusiveUtcDays` + `availableHours`. Test checks the response and that the prompt contains `Number of days: 5` and `Total available hours: 7.5` |
| Deadline today | 1-day plan | Test: `days: 1`, `availableHours: 1.5`. Unit test covers any time of day |
| Past deadline / over 30 days | 400, no model call | `checkPlanWindow` runs before the model. Tests assert `stub.calls === 0` |
| Preview and regenerate | No new StudyPlan | Test previews twice and asserts `countDocuments() === 0` |
| Confirm preview | One plan, correct goalId | Test: 201, `source: "ai"`, one doc with the right goalId, model not called |
| Goal edited after preview | 409 | Test PATCHes the goal after preview, then confirm returns 409 and nothing is saved |
| Invalid / unknown ID | 400 / 404 | Tests cover `"abc"`, a 12-char string, a number, a missing id, and a random ObjectId |
| Empty model answer | 502, no plan | Whitespace-only stub reply gives 502 and 0 docs. A model that throws also gives 502 |
| Extra | | Blank / 50,001-char / missing-version confirm returns 400 (exactly 50,000 is accepted). Deadline passed between preview and confirm returns 400. DB error returns 500. Duplicate `previewId` confirm returns 409 (two confirms run concurrently). Manual plans still save |

Live evidence: run `npm run smoke` with a real key (see `evidence/README.md`). The empty-answer case can't be forced against live Gemini, so only the stub test covers it.

## Limitations

- No auth; single user; run it locally only.
- UTC days throughout. A learner far from UTC may see "today" change at a different hour than they expect.
- 30-day cap (keeps output within `maxOutputTokens: 5000`).
- The model's time allocations are not parsed or checked in code. The per-day limit is only asked for in the prompt, so check it by hand.
- Chat (`/api/ai/chat`) and its in-memory history are unchanged from class (Week 3 topic). It now uses the same injected model.

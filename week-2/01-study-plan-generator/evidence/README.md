# Evidence

Captured live with Google Gemini (`gemini-3.5-flash-lite`) through LangChain `ChatGoogle`.

- `smoke-*.json`: every acceptance request (create goal, preview, regenerate, deadline today, past / over-30-day deadlines, confirm, duplicate confirm, stale preview, invalid / unknown IDs) with its live HTTP status and response.
- `server.log`: server output during the run.
- `test-output.txt`: `npm test`.

## Screenshots (`screenshots/`)

- `01-dashboard.png`: Dashboard with goals and plans
- `02-goals.png`: Goals page, including the seeded React goal
- `03-plan-preview.png`: AI plan preview (not saved yet) with Regenerate and Confirm
- `04-plan-confirmed.png`: Plan saved after Confirm and save

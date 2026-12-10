# Evidence

Captured live with Google Gemini (`gemini-3.5-flash-lite`) through LangChain `ChatGoogle`.

- `01-...txt` to `15-...txt`: one file per acceptance request with the live response and HTTP status (rubric, submissions, draft reviews with code + injection and summary-only, edit and approve, repeat approval 409, validation and 404 cases, second draft, persisted reviews).
- `server.log`: server output during the run.
- `test-output.txt`: `npm test`.

## Screenshots (`screenshots/`)

- `01-review-dashboard.png`: Submission, rubric, AI draft, and an instructor-approved review
- `02-submissions.png`: Submissions with their status
- `03-rubrics.png`: Saved rubric with criteria

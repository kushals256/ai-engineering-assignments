# Evidence

Captured live with Google Gemini (`gemini-3.5-flash-lite`) through LangChain `ChatGoogle`.

- `01-...txt` to `14-...txt`: one file per acceptance request with the live response and HTTP status (profiles, generated question sets for Beginner / Intermediate / Advanced, correct / incorrect / injection reviews, coding rubric, validation errors, history).
- `server.log`: server output during the run.
- `test-output.txt`: `npm test`.

## Screenshots (`screenshots/`)

- `01-profiles.png`: Saved interview profiles
- `02-practice-questions.png`: Generated question set for the selected profile
- `03-answer-feedback.png`: Answer evaluated with the conceptual rubric
- `04-feedback-history.png`: Saved feedback history (persists after refresh)

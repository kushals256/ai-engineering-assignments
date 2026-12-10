# Evidence

Run `npm run smoke` (in `server/`, with the API running on a real `GEMINI_API_KEY`) to capture live responses here. The script writes `smoke-<timestamp>.json` with every acceptance request and its status/response.

Also add screenshots of the Plans page (preview, regenerate, confirm, stale-preview error) and a MongoDB view of the `studyplans` collection before and after confirm.

`test-output.txt` is the real output of `npm test` (stub model, local MongoDB, no API key).

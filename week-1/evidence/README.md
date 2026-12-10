# Week 1 evidence

Captured live with Google Gemini (`gemini-3.5-flash-lite`). #01 calls Gemini through the native Google Gen AI SDK (`@google/genai`); #02-#06 use LangChain `ChatGoogle`. #03 and #06 search the web with Tavily.

- `01.md` ... `06.md`: every acceptance-test request with its live HTTP status and response, written by `npm run smoke`.
- `server-0N.log`: the server terminal for each run. `[tool] ...` lines show actual tool executions (name, input, result); `[label] model requested tool ...` lines show the agent's tool calls; `[career] retrieved <url>` lists every URL returned by search.
- `test-output.txt`: `npm test`.

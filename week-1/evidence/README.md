# Week 1 evidence

Captured live on 2026-12-10 with Groq (`LLM_PROVIDER=groq`, model `openai/gpt-oss-120b`). No Tavily key was set, so #03 and #06 ran with web search disabled, and their answers disclose this.

- `01.md` ... `06.md`: every acceptance-test request with the real HTTP status and response, written by `npm run smoke`.
- `server-0N.log`: the server terminal for each run. The `[tool] ...` lines show actual tool executions (name, input, result), and the `[label] model requested tool ...` lines show the agent's tool calls.
- `test-output.txt`: `npm test` (no API key needed).

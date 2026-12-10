# Evidence

- `*-live.txt`: real run on Groq (`openai/gpt-oss-120b`, `LLM_PROVIDER=groq`). It shows the exact messages sent to the model at each step and the real replies.
- `*-stub.txt`: the same script with an echo model (no API key). It shows how the context is assembled; those replies are echoes, not AI output.
- Re-run with `npm run trace` (or `npm run trace -- --stub`).

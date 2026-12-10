# Evidence

- `*-live.txt`: live run of `npm run trace` with Google Gemini (`gemini-3.5-flash-lite`) through LangChain `ChatGoogle`. It shows the exact messages sent to the model at each step and the model's replies.
- `*-stub.txt`: the same script with `--stub` (an echo model), isolating how the context is assembled.

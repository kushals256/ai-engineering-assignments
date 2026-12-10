# Week 3 - Conversation memory

The three assignments are successive milestones of one mini-project, a coding tutor. Each milestone is its own folder, so the Map version and the MongoDB version can be run and graded separately.

| # | Assignment | Folder | Port | Storage |
|---|---|---|---|---|
| 01 | Memory-Enabled Coding Tutor | [01-memory-tutor](01-memory-tutor) | 8101 | stateless -> global array -> `Map` |
| 02 | Multi-Conversation AI Chat UI | [02-multi-chat-ui](02-multi-chat-ui) | 5176 | React state (talks to 01 or 03) |
| 03 | Persistent AI Conversation History | [03-persistent-memory](03-persistent-memory) | 8103 | MongoDB `Conversation` + `Message` |

Run the chat UI against the Map backend:

```bash
cd week-3/01-memory-tutor && npm install && cp .env.example .env && npm start
cd week-3/02-multi-chat-ui && npm install && npm run dev            # http://localhost:5176
```

Against the MongoDB backend (03, plus the bonus where chats reopen after a refresh):

```bash
cd week-3/03-persistent-memory && npm install && cp .env.example .env && npm start
cd week-3/02-multi-chat-ui && npm run dev:persistent
```

Every package has `npm test` (no API key needed; 03 needs a local `mongod`).

## Common rules applied

- Conversation IDs must be 1-100 letters, digits, `-` or `_`. Prompts must be non-blank and at most 4,000 characters.
- Model input is always `[system prompt, ...this conversation's history, current prompt]`. The current prompt appears exactly once.
- History is written only after a successful, non-empty model reply. `502` means provider failure, `400` invalid input, and `500` a database failure (03).
- Synthetic test data only. IDs separate histories but are not authentication.

## Limitations (all three)

- **Authorization:** anyone who knows or guesses a conversation ID can read or extend it. A real app needs users and an owner check on every query.
- **RAM lifetime (01):** the `Map` is lost on restart and is not shared between server processes.
- **Concurrent turns:** two requests with the same ID at the same time both read the same history, and both turns are appended. Nothing locks a conversation.
- **Growing context:** the full history is sent every time, so cost and latency grow until the model's context limit is hit. A sliding window or summarization (future classes) would fix this.

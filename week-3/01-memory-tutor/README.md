# Week 3 / 01 - Memory-Enabled Coding Tutor

Express + LangChain `ChatGoogle`. Three milestones live side by side, so you can compare what the model sees at each stage.

| Milestone | Route | Memory |
|---|---|---|
| 1. Stateless | `POST /api/tutor/stateless` `{ prompt }` | none: system + current message |
| 2. Global array | `POST /api/tutor/array-demo` `{ prompt }`, `DELETE /api/tutor/array-demo` | one module-level array shared by everyone |
| 3. Map (final) | `POST /api/tutor/chat` `{ conversationId, prompt }` | `Map<conversationId, messages[]>` |
| Clear | `DELETE /api/tutor/conversations/:id` -> `204` | deletes one Map entry |

## Run

```bash
npm install
cp .env.example .env      # LLM API key
npm start                 # http://localhost:8101
npm test                  # 20 tests, no key needed
npm run trace -- --stub   # prints model input at every stage without calling Gemini
npm run trace             # same, with live model replies (evidence/trace-live.txt)
```

```http
POST /api/tutor/chat
{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }
-> 200 { "conversationId": "chat-1", "response": "..." }
```

## Structure

- `services/memory.service.js`: the Map store (`getHistory` returns a copy, `appendTurn`, `clear`). History logic lives only here.
- `services/arrayMemory.service.js`: the intermediate global-array version, kept only for the demo.
- `services/llm.service.js`: invokes the model, extracts text, rejects empty output, and optionally traces the input (`TRACE_MODEL_INPUT=1`).
- `controllers/tutor.controller.js`: validation and message assembly. The current prompt is added to this request's messages only. Both messages are stored after success, so the prompt is never duplicated and a failure leaves no half-turn.

## What the trace shows (`evidence/trace-live.txt`, `evidence/trace-stub.txt`)

1. Stateless: the second question arrives with no earlier messages, so the model cannot know the preferred language.
2. Global array: "Chat B" receives Chat A's "my preferred language is JavaScript". This is a cross-conversation leak, and the reason a single global array is unsafe.
3. Map: chat-a's input holds only chat-a messages. After `DELETE chat-a`, chat-a starts empty while chat-b still has its history.

`evidence/trace-live.txt` is the same run with live model replies: in stage 1 the model cannot recall the language, in stage 2 chat B is answered from the shared history, and in stage 3 each chat recalls only its own preference until it is cleared.

## Acceptance tests (automated in `test/tutor.api.test.js`)

| Scenario | Result |
|---|---|
| Chat A JavaScript / Chat B Python | Each model input holds only its own preference |
| Simplify previous example | Previous assistant message is in the input |
| Clear chat A | A's next input is system + user only |
| Chat B after clearing A | B history intact |
| Restart backend | New app instance -> empty history |
| Missing ID / empty prompt / bad ID | `400`, model not called |
| Model failure / empty reply | `502`, history unchanged |

Bonus: `test/memory.service.test.js` holds dependency-free unit tests for the Map store, using `node:test`.

## Why this is not enough

- **IDs are not authentication.** The ID only selects a partition; nothing checks who is asking.
- **Memory is lost on restart.** The `Map` lives in the process's RAM (fixed in 03 with MongoDB).
- **Unbounded growth.** Every turn adds two messages and the whole array is sent each time.

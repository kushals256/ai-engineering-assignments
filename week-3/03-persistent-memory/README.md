# Week 3 / 03 - Persistent AI Conversation History

The tutor from 01 with the `Map` replaced by MongoDB (Mongoose). The chat contract is unchanged, and two read-only history routes are added.

```bash
npm install
cp .env.example .env      # LLM API key, MONGO_URI
npm run seed              # optional: two synthetic conversations
npm start                 # http://localhost:8103
npm test                  # 12 tests against local mongod (test DB is dropped afterwards)
npm run trace -- --stub   # restart demo without Gemini
npm run trace             # restart demo with live model (evidence/restart-trace-live.txt)
```

## Data

| Collection | Fields |
|---|---|
| `Conversation` | `_id` (string conversation ID), `title` (first prompt, max 100 chars), `createdAt`, `updatedAt` |
| `Message` | `_id` (ObjectId), `conversationId` (string ref), `role` (`user`/`assistant`), `content`, timestamps |

Index: `{ conversationId: 1, createdAt: 1, _id: 1 }`. `conversationId` is a reference by value; MongoDB does not enforce it like a foreign key.

## API

| Route | Response |
|---|---|
| `POST /api/tutor/chat` `{ conversationId, prompt }` | `200 { conversationId, response }` (same as 01) |
| `GET /api/conversations` | `[{ id, title, updatedAt }]`, latest activity first |
| `GET /api/conversations/:id/messages` | `{ conversationId, messages: [{ role, content }] }` oldest first; `404` unknown, `400` invalid ID |
| `DELETE /api/tutor/conversations/:id` | `204`, removes the conversation and its messages |

The GET routes are plain database queries and never call the model (a test checks this).

## How history becomes model input

`services/history.service.js#getHistory`:

```
Message.find({ conversationId })
  .sort({ createdAt: 1, _id: 1 })   // chronological; _id breaks ties
  .select({ role: 1, content: 1, _id: 0 })
  .lean()                            // plain objects, not Mongoose documents
  -> map to { role, content }
```

The controller then sends `[{ role: "system", ... }, ...history, { role: "user", content: prompt }]`. Both messages of a turn share one `createdAt`, so their order comes from `_id` (an ordered `insertMany` generates increasing ObjectIds). The test `equal timestamps ordered by _id` checks this.

## Successful-turn write

1. `Conversation.updateOne({ _id }, { $setOnInsert: { title } }, { upsert: true, timestamps: true })` creates the metadata on the first turn, keeps the original title afterwards, and bumps `updatedAt`.
2. `Message.insertMany([user, assistant], { ordered: true })`.

Both writes are awaited before `200` is sent. **This is not atomic.** If step 2 fails after step 1, the conversation exists without that turn, and the client gets `500` (never a false success). A transaction on a replica set would make it atomic.

Error mapping: history read fails -> `500` before any model call; model fails or returns empty -> `502` with nothing written; save fails -> `500`. `bufferCommands` is off, so a down database fails fast instead of hanging.

## Acceptance tests (`test/persistent.api.test.js`)

| Scenario | Result |
|---|---|
| Fresh ID, first turn | 1 conversation, 2 messages |
| Second turn | Same metadata and title, 4 messages, `updatedAt` bumped |
| Restart and reuse ID | New app instance; stored history is in the model input (`evidence/restart-trace-live.txt`) |
| Different ID | No messages from the first conversation |
| List | Correct titles, latest activity first |
| Read existing / unknown | Ordered messages / `404` |
| Provider failure | `502`, no documents written |
| Database unavailable | Controlled `500`, model not called |

Inspect the data yourself: `mongosh week3-tutor --eval 'db.messages.find().sort({createdAt:1,_id:1})'`.

## Remaining limits

- IDs do not establish ownership: there is no authentication or authorization.
- Concurrent turns on one ID can interleave.
- History is unbounded and is sent in full each time.
- The Map-only tests stay in `01-memory-tutor`; this folder has its own database tests.

# Week 3 / 02 - Multi-Conversation AI Chat UI

React 19 + Vite. Separate chats, each with its own UUID, that you can switch between while the page is open. By default it talks to the Map backend from 01 through the Vite proxy (`/api` -> `http://localhost:8101`).

```bash
npm install
npm run dev              # http://localhost:5176, uses week-3/01 on :8101
npm run dev:persistent   # uses week-3/03 (MongoDB) on :8103 (bonus)
npm test                 # state logic tests
npm run build
```

## State design

`src/chatState.js` holds pure, immutable state helpers (unit-tested). `App.jsx` holds:

- `state.chats`: an object keyed by ID; each record is `{ id, title, messages, error, loaded }`
- `state.order`: the list order
- `state.activeId`: the visible transcript is derived from this
- `state.pendingId`: the chat waiting for a reply
- `prompt`: the input text

Rules:

- **IDs:** `crypto.randomUUID()` runs in the lazy `useState` initializer for the first chat and in the New Chat handler. It never runs per request.
- **Titles:** a chat's title is its first user message (up to 40 characters). No LLM titles.
- **Sending:** the originating ID is captured before `await`. The reply is appended to that chat, and the response's `conversationId` must match it.
- **While pending:** sending, New Chat, switching and delete are disabled. Even if they weren't, the reply would still go to the originating chat.
- **Errors:** a failed request (for example `502`) shows the error and marks the user message "not answered". It never becomes an assistant bubble. Empty input cannot be sent.

## Acceptance tests

| Scenario | How to check |
|---|---|
| Chat A, two messages | DevTools Network: both requests carry the same `conversationId` |
| New chat B | New UUID shown in the header, blank transcript |
| Ask B about A | B's requests carry B's ID; the backend has no A history for that ID |
| Switch back to A | A transcript restored; next request uses A's ID |
| Switch during loading | Other chats are disabled while pending (unit test `switching is blocked`) |
| Backend 502 | Red error, no assistant message (unit test `failed request...`) |
| Refresh page | With the 01 backend, the list is gone, and the sidebar says it is not saved |

## Bonus

- **Remove from list:** local only. The server's Map history for that ID is still there.
- **Delete server history too:** calls `DELETE /api/tutor/conversations/:id` with the selected ID first, then removes the chat locally.
- **With the 03 backend:** on load the app calls `GET /api/conversations`. When that works, saved chats appear in the list and their messages load from `GET /api/conversations/:id/messages` when opened, so chats survive a refresh. With the 01 backend that route returns 404, and the UI stays in local-only mode.

## UI state vs server RAM vs model input

- **UI state:** what this browser tab displays. It is gone on refresh.
- **Server RAM (01):** the Map history per ID. It is gone on server restart and is shared by any tab that sends the same ID.
- **Model input:** what the backend actually sends to Gemini on one request: the system prompt, the server-side history for that ID, and the new prompt. The UI transcript is never sent, which is why the backend's history is what counts.

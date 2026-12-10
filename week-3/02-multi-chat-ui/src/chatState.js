// Pure, immutable state helpers. Kept outside React so they can be tested
// with node --test.

export function makeChat(id) {
  return { id, title: "New chat", messages: [], error: "", loaded: true };
}

export function initialState(newId) {
  const chat = makeChat(newId());
  return { order: [chat.id], chats: { [chat.id]: chat }, activeId: chat.id, pendingId: null };
}

export function addChat(state, id) {
  const chat = makeChat(id);
  return { ...state, order: [id, ...state.order], chats: { ...state.chats, [id]: chat }, activeId: id };
}

export function selectChat(state, id) {
  if (state.pendingId || !state.chats[id]) return state; // switching blocked while a request is pending
  return { ...state, activeId: id };
}

function updateChat(state, id, fn) {
  const chat = state.chats[id];
  if (!chat) return state;
  return { ...state, chats: { ...state.chats, [id]: fn(chat) } };
}

// Title = first user message (no LLM-generated titles).
export function startRequest(state, id, text) {
  return updateChat({ ...state, pendingId: id }, id, (chat) => ({
    ...chat,
    title: chat.messages.length ? chat.title : text.slice(0, 40),
    error: "",
    messages: [...chat.messages, { role: "user", content: text }],
  }));
}

// The reply is written to the chat that STARTED the request (originId),
// whatever chat is active now.
export function finishRequest(state, originId, responseText) {
  return updateChat({ ...state, pendingId: null }, originId, (chat) => ({
    ...chat,
    messages: [...chat.messages, { role: "assistant", content: responseText }],
  }));
}

// A failed request never becomes an assistant message. The unanswered user
// message is marked failed so the transcript matches what the server stored.
export function failRequest(state, originId, errorMessage) {
  return updateChat({ ...state, pendingId: null }, originId, (chat) => {
    const messages = [...chat.messages];
    const last = messages.at(-1);
    if (last?.role === "user") messages[messages.length - 1] = { ...last, failed: true };
    return { ...chat, messages, error: errorMessage };
  });
}

export function removeChat(state, id, newId) {
  if (state.pendingId) return state;
  const order = state.order.filter((x) => x !== id);
  const chats = { ...state.chats };
  delete chats[id];
  if (!order.length) return initialState(newId);
  return { ...state, order, chats, activeId: state.activeId === id ? order[0] : state.activeId };
}

// Bonus (MongoDB backend): merge server conversations into the list.
// Messages are fetched lazily when a chat is opened (loaded: false).
export function mergeServerConversations(state, conversations) {
  const chats = { ...state.chats };
  const order = [...state.order];
  for (const c of conversations) {
    if (chats[c.id]) continue;
    chats[c.id] = { id: c.id, title: c.title.slice(0, 40), messages: [], error: "", loaded: false };
    order.push(c.id);
  }
  return { ...state, chats, order };
}

export function setLoadedMessages(state, id, messages) {
  return updateChat(state, id, (chat) => ({ ...chat, messages, loaded: true }));
}

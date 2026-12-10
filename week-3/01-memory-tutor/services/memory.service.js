// Stage 3: conversation memory kept in RAM, partitioned by conversation ID.
// - Lost when the server restarts.
// - IDs separate histories but are NOT authentication: anyone who knows an ID
//   can read/extend that conversation through the API.
// - Each history grows without limit (no window or summarization yet).
export function createMemoryStore() {
  const conversations = new Map();

  return {
    // Unseen IDs simply have an empty history. A copy is returned so callers
    // cannot mutate stored history by accident.
    getHistory(conversationId) {
      return (conversations.get(conversationId) ?? []).map((m) => ({ ...m }));
    },
    // Called only after a successful, non-empty model response, so a failed
    // request never leaves a dangling user message behind.
    appendTurn(conversationId, userContent, assistantContent) {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push(
        { role: "user", content: userContent },
        { role: "assistant", content: assistantContent },
      );
    },
    clear(conversationId) {
      return conversations.delete(conversationId);
    },
    has(conversationId) {
      return conversations.has(conversationId);
    },
    get size() {
      return conversations.size;
    },
  };
}

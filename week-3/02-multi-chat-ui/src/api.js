async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, { headers: { "Content-Type": "application/json" }, ...options });
  if (res.status === 204) return null;
  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON error page (e.g. backend not running)
  }
  if (!res.ok) {
    const error = new Error(data?.error || `Request failed (HTTP ${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

export const sendChat = (conversationId, prompt) =>
  request("/tutor/chat", { method: "POST", body: JSON.stringify({ conversationId, prompt }) });

export const clearServerConversation = (conversationId) =>
  request(`/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });

// Only the MongoDB backend (Assignment 03) has these routes.
export const listConversations = () => request("/conversations");
export const getMessages = (conversationId) => request(`/conversations/${encodeURIComponent(conversationId)}/messages`);

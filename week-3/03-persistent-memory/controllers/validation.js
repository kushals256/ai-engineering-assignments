export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT_LENGTH = 4000;

export function validateConversationId(id) {
  return typeof id === "string" && ID_PATTERN.test(id) ? null : "conversationId must be 1-100 letters, digits, hyphens or underscores";
}

export function validatePrompt(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) return "prompt must be a non-empty string";
  if (prompt.length > MAX_PROMPT_LENGTH) return `prompt must be at most ${MAX_PROMPT_LENGTH} characters`;
  return null;
}

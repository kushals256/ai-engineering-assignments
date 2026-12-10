// Turns an AIMessage (or any message-like object) into plain text.
// Gemini can return content as a string or as an array of parts.
export function messageText(message) {
  if (!message) return "";
  if (typeof message.text === "string" && message.text.trim()) return message.text.trim();
  const { content } = message;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.type === "text" ? part.text : ""))
      .join("")
      .trim();
  }
  return "";
}

export class EmptyResponseError extends Error {
  constructor() {
    super("Model returned an empty response");
    this.name = "EmptyResponseError";
  }
}

function textOf(message) {
  if (typeof message?.text === "string" && message.text.trim()) return message.text.trim();
  const c = message?.content;
  if (typeof c === "string") return c.trim();
  if (Array.isArray(c)) return c.map((p) => (typeof p === "string" ? p : p?.text ?? "")).join("").trim();
  return "";
}

// Logs what the model actually receives (roles, sizes, short preview).
export function traceMessages(label, messages) {
  if (process.env.TRACE_MODEL_INPUT !== "1") return;
  console.log(`[model input] ${label}: ${messages.length} messages`);
  messages.forEach((m, i) => console.log(`  ${i}. ${m.role.padEnd(9)} ${JSON.stringify(m.content.slice(0, 70))}${m.content.length > 70 ? "..." : ""}`));
}

// messages: [{ role: "system"|"user"|"assistant", content }]
export async function generateReply(llm, messages, label = "chat") {
  traceMessages(label, messages);
  const text = textOf(await llm.invoke(messages));
  if (!text) throw new EmptyResponseError();
  return text;
}

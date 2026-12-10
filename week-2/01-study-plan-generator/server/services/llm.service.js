import { ChatGoogle } from "@langchain/google";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Builds the LangChain Gemini client. Called once from index.js and the
// instance is reused for every request. Tests never call this; they inject
// a stub with the same `invoke(messages)` shape into createApp().
export function createLlm({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || DEFAULT_MODEL,
} = {}) {
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and set it.");
  }
  return new ChatGoogle({
    model,
    apiKey,
    temperature: 0.2,
    maxOutputTokens: 5000,
  });
}

// Normalises a LangChain AIMessage into plain trimmed text.
export function extractText(result) {
  if (typeof result?.text === "string") return result.text.trim();
  const content = result?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text ?? ""))
      .join("")
      .trim();
  }
  return "";
}

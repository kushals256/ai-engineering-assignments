import { ChatGoogle } from "@langchain/google";
import { ChatGroq } from "@langchain/groq";

// Groq's free tier allows ~8,000 tokens per minute. LangChain treats that 429
// as "quota exhausted" and does not retry, so retry per-minute limits here
// (exponential backoff, ~2 minutes in total) and fail fast on anything else.
function retryGroqPerMinuteLimit(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 429 && /per minute/i.test(String(error?.message))) return;
  throw error;
}

// LLM_PROVIDER=groq switches to Groq (used to capture evidence without a
// Gemini key). Gemini is the default, as in class.
function createGroqLlm({ temperature, maxTokens }) {
  if (!process.env.GROQ_API_KEY) throw new Error("Missing GROQ_API_KEY. Copy .env.example to .env and set it.");
  return new ChatGroq({ maxRetries: 7, onFailedAttempt: retryGroqPerMinuteLimit, model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", apiKey: process.env.GROQ_API_KEY, temperature, maxTokens });
}


export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Builds the LangChain Gemini client. Called once from index.js and the
// instance is reused for every request. Tests never call this; they inject
// a stub with the same `invoke(messages)` shape into createApp().
export function createLlm({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || DEFAULT_MODEL,
} = {}) {
  if ((process.env.LLM_PROVIDER || "gemini").toLowerCase() === "groq") return createGroqLlm({ temperature: 0.2, maxTokens: 8000 });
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

import { HttpError } from "../middleware/errors.js";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Creates the ChatGoogle client once. Imported lazily so tests never need the
// provider package configured or an API key.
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
async function createGroqLlm({ temperature = 0.2, maxTokens = 4096 } = {}) {
  if (!process.env.GROQ_API_KEY) throw new Error("Missing GROQ_API_KEY. Copy .env.example to .env and set it.");
  const { ChatGroq } = await import("@langchain/groq");
  return new ChatGroq({ maxRetries: 7, onFailedAttempt: retryGroqPerMinuteLimit, model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", apiKey: process.env.GROQ_API_KEY, temperature, maxTokens });
}
export async function createLlm({ apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL || DEFAULT_MODEL } = {}) {
  if ((process.env.LLM_PROVIDER || "gemini").toLowerCase() === "groq") return createGroqLlm();
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and set it.");
  const { ChatGoogle } = await import("@langchain/google");
  return new ChatGoogle({ model, apiKey, temperature: 0.2, maxOutputTokens: 2048 });
}

function extractText(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) return result.text;
  const { content } = result;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === "string" ? part : part?.type === "text" ? part.text : "")).join("");
  }
  return "";
}

// Reusable invocation layer: system prompt + user prompt in, trimmed plain text out.
// Provider failures and empty output both become 502 so the caller never saves anything.
export async function generateText(llm, systemPrompt, userPrompt) {
  let result;
  try {
    result = await llm.invoke([
      ["system", systemPrompt],
      ["human", userPrompt],
    ]);
  } catch (err) {
    console.error("Model call failed:", err?.name, err?.message);
    throw new HttpError(502, "AI provider request failed. Nothing was saved.");
  }
  const text = extractText(result).trim();
  if (!text) throw new HttpError(502, "AI returned an empty response. Nothing was saved.");
  return text;
}

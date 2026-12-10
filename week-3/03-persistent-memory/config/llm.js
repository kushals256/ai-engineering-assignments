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


// Created once at startup and reused for every request.
export function createLlm() {
  if ((process.env.LLM_PROVIDER || "gemini").toLowerCase() === "groq") return createGroqLlm({ temperature: 0.3, maxTokens: 4096 });
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and set it.");
  return new ChatGoogle({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.3,
    maxOutputTokens: 1500,
  });
}

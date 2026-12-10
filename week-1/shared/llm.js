// Reusable model clients. Each server creates one client at startup and
// reuses it for every request (never inside a route handler).
import { ChatGoogle } from "@langchain/google";
import { ChatGroq } from "@langchain/groq";
import { GoogleGenAI } from "@google/genai";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

// Groq's free tier allows ~8,000 tokens per minute. LangChain treats that 429
// as "quota exhausted" and does not retry, so retry per-minute limits here
// (exponential backoff, ~2 minutes in total) and fail fast on anything else.
function retryGroqPerMinuteLimit(error) {
  const status = error?.status ?? error?.response?.status;
  if (status === 429 && /per minute/i.test(String(error?.message))) return;
  // Groq rejects a malformed tool call (tool_use_failed) for the whole
  // request; a fresh attempt usually produces a valid call.
  if (status === 400 && /tool_use_failed|tool call validation failed/i.test(String(error?.message))) return;
  throw error;
}

// LLM_PROVIDER=groq switches to Groq (used to capture evidence without a
// Gemini key). Gemini is the default, as in class.
export function provider() {
  return (process.env.LLM_PROVIDER || "gemini").trim().toLowerCase();
}

export function requireEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    // Only the variable name is printed, never its value.
    throw new Error(`Missing ${name}. Copy .env.example to .env and set it.`);
  }
  return value;
}

export function modelName() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

// LangChain chat model (assignments 02-06).
export function createChatModel({ temperature = 0.2, maxOutputTokens = 2048 } = {}) {
  if (provider() === "groq") {
    return new ChatGroq({ maxRetries: 7, onFailedAttempt: retryGroqPerMinuteLimit,
      model: process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
      apiKey: requireEnv("GROQ_API_KEY"),
      temperature,
      // gpt-oss models spend tokens on reasoning first, so allow more room.
      maxTokens: Math.max(maxOutputTokens, 4096),
    });
  }
  return new ChatGoogle({
    model: modelName(),
    apiKey: requireEnv("GEMINI_API_KEY"),
    temperature,
    maxOutputTokens,
  });
}

// Native Gemini SDK client (assignment 01).
export function createGenAIClient() {
  return new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") });
}

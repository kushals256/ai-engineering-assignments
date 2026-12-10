// Reusable model clients. Each server creates one client at startup and
// reuses it for every request (never inside a route handler).
import { ChatGoogle } from "@langchain/google";
import { GoogleGenAI } from "@google/genai";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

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

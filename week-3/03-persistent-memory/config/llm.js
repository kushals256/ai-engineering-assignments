import { ChatGoogle } from "@langchain/google";

// Created once at startup and reused for every request.
export function createLlm() {
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and set it.");
  return new ChatGoogle({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.3,
    maxOutputTokens: 1500,
  });
}

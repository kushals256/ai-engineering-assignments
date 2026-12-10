// Shows that history survives a restart: chat, "restart" (new app + new DB
// connection), then ask a follow-up with the same ID and print the model input.
//   npm run trace           -> Gemini (needs GEMINI_API_KEY)
//   npm run trace -- --stub -> echo model; shows context assembly only
import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { connectDB } from "../config/db.js";
import Message from "../models/Message.js";

process.env.TRACE_MODEL_INPUT = "1";
const stub = process.argv.includes("--stub");
const llm = stub ? { invoke: async (m) => ({ text: `[stub echo] ${m.at(-1).content}` }) } : (await import("../config/llm.js")).createLlm();
const id = `restart-demo-${Date.now()}`;

async function session(label, prompts) {
  await connectDB();
  const server = createApp({ llm }).listen(0);
  await new Promise((r) => server.once("listening", r));
  console.log(`\n=== ${label} ===`);
  for (const [conversationId, prompt] of prompts) {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/tutor/chat`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }),
    });
    console.log(`<- HTTP ${res.status} ${JSON.stringify(await res.json()).slice(0, 160)}\n`);
  }
  console.log(`messages stored for ${id}: ${await Message.countDocuments({ conversationId: id })}`);
  server.close();
  server.closeAllConnections();
  await mongoose.disconnect();
}

await session("Before restart", [[id, "My preferred language is JavaScript."]]);
await session("After restart (new process state, same database)", [[id, "Which language do I prefer?"], [`${id}-other`, "Which language do I prefer?"]]);

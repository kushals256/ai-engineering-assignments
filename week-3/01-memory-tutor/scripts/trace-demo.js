// Prints the exact messages sent to the model at each stage.
//   npm run trace           -> uses Gemini (needs GEMINI_API_KEY)
//   npm run trace -- --stub -> uses an echo model, no key needed; shows only
//                              the context assembly, replies are NOT real AI output.
import "dotenv/config";
import { createApp } from "../app.js";

process.env.TRACE_MODEL_INPUT = "1";
const useStub = process.argv.includes("--stub");
const llm = useStub
  ? { invoke: async (m) => ({ text: `[stub echo] ${m.at(-1).content}` }) }
  : (await import("../config/llm.js")).createLlm();

const server = createApp({ llm }).listen(0);
await new Promise((r) => server.once("listening", r));
const base = `http://127.0.0.1:${server.address().port}/api/tutor`;
const post = async (path, body) => {
  const res = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  console.log(`<- HTTP ${res.status} ${JSON.stringify(data).slice(0, 160)}\n`);
};

console.log(`\n=== Stage 1: stateless (${useStub ? "stub" : process.env.LLM_PROVIDER || "gemini"}) ===`);
await post("/stateless", { prompt: "My preferred language is JavaScript." });
await post("/stateless", { prompt: "Which language do I prefer?" });

console.log("=== Stage 2: one global array (two different 'chats' share it) ===");
await post("/array-demo", { prompt: "Chat A: my preferred language is JavaScript." });
await post("/array-demo", { prompt: "Chat B: my preferred language is Python." });
await post("/array-demo", { prompt: "Chat B: which language do I prefer?" });

console.log("=== Stage 3: Map keyed by conversation ID ===");
await post("/chat", { conversationId: "chat-a", prompt: "My preferred language is JavaScript." });
await post("/chat", { conversationId: "chat-b", prompt: "My preferred language is Python." });
await post("/chat", { conversationId: "chat-a", prompt: "Which language do I prefer?" });
await post("/chat", { conversationId: "chat-b", prompt: "Which language do I prefer?" });
await fetch(`${base}/conversations/chat-a`, { method: "DELETE" });
console.log("(cleared chat-a)\n");
await post("/chat", { conversationId: "chat-a", prompt: "Which language do I prefer?" });
await post("/chat", { conversationId: "chat-b", prompt: "Simplify your previous answer." });
server.close();
server.closeAllConnections();

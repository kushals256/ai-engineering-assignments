import { messageText } from "./text.js";

export class EmptyAnswerError extends Error {
  constructor() {
    super("Model returned an empty answer");
    this.name = "EmptyAnswerError";
  }
}

// Logs the agent's message sequence (user -> tool request -> tool result ->
// final answer) to the server terminal. Nothing here is sent to the client.
export function logTrace(label, messages) {
  for (const m of messages) {
    const type = m.getType?.() ?? m._getType?.() ?? m.role;
    if (type === "ai" && m.tool_calls?.length) {
      for (const call of m.tool_calls) {
        console.log(`[${label}] model requested tool ${call.name} ${JSON.stringify(call.args)}`);
      }
    } else if (type === "tool") {
      const preview = messageText(m).slice(0, 160).replace(/\s+/g, " ");
      console.log(`[${label}] tool result (${m.name}): ${preview}`);
    }
  }
}

// Invokes a LangChain agent with one user message and returns
// { text, messages }. text is the final AI message only.
export async function runAgent(agent, prompt, label = "agent") {
  const result = await agent.invoke({ messages: [{ role: "user", content: prompt }] });
  logTrace(label, result.messages);
  const text = messageText(result.messages.at(-1));
  if (!text) throw new EmptyAnswerError();
  return { text, messages: result.messages };
}

// Shared tail of every agent route: 200 with text, or 502 on failure.
export async function respondWithAgent(res, agent, prompt, label) {
  try {
    const { text } = await runAgent(agent, prompt, label);
    return res.json({ response: text });
  } catch (error) {
    console.error(`[${label}] agent call failed:`, error.name, error.message);
    return res.status(502).json({ error: "AI service failed. Please try again later." });
  }
}

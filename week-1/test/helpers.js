import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { AIMessage } from "@langchain/core/messages";
import { tool } from "langchain";
import { z } from "zod";

// A fake chat model that replays scripted AI messages and records every
// input it receives. Lets us exercise real agents and tools without Gemini.
export class ScriptedChatModel extends BaseChatModel {
  constructor(steps = []) {
    super({});
    this.steps = steps;
    this.calls = [];
  }
  _llmType() {
    return "scripted";
  }
  bindTools() {
    return this;
  }
  async _generate(messages) {
    this.calls.push(messages);
    const step = this.steps.shift();
    if (step === undefined) throw new Error("ScriptedChatModel: no more scripted steps");
    if (step instanceof Error) throw step;
    const message = typeof step === "string" ? new AIMessage(step) : step;
    return { generations: [{ message, text: typeof message.content === "string" ? message.content : "" }] };
  }
}

export function toolCall(name, args, id = `${name}-${Math.random().toString(36).slice(2, 8)}`) {
  return new AIMessage({ content: "", tool_calls: [{ name, args, id, type: "tool_call" }] });
}

export function toolCalls(calls) {
  return new AIMessage({
    content: "",
    tool_calls: calls.map(([name, args], i) => ({ name, args, id: `${name}-${i}`, type: "tool_call" })),
  });
}

// Simple LLM stub for llm.invoke(messages) style code.
export function stubLlm(reply) {
  const calls = [];
  return {
    calls,
    async invoke(messages) {
      calls.push(messages);
      if (reply instanceof Error) throw reply;
      return { text: reply, content: reply };
    },
  };
}

// Fake Tavily tool with the same name the real TavilySearch tool uses.
export function fakeSearchTool(response) {
  const calls = [];
  const t = tool(
    async (input) => {
      calls.push(input);
      return JSON.stringify(typeof response === "function" ? response(input) : response);
    },
    { name: "tavily_search", description: "fake web search", schema: z.object({ query: z.string() }) },
  );
  t.calls = calls;
  return t;
}

export async function startApp(app) {
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    async post(path, body, raw = false) {
      const res = await fetch(base + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw ? body : JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    },
    close: () => new Promise((r) => server.close(r)),
  };
}

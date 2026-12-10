import { createAgent } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import { CAREER_SYSTEM_PROMPT, CAREER_NO_SEARCH_NOTE } from "./prompt.js";

// maxResults/topic/searchDepth control how search runs, not whether every
// result is true.
export function createSearchTool() {
  return new TavilySearch({ maxResults: 5, topic: "general", searchDepth: "basic" });
}

export function createCareerAgent({ llm, searchTool = createSearchTool() }) {
  return createAgent({ model: llm, tools: searchTool ? [searchTool] : [], systemPrompt: searchTool ? CAREER_SYSTEM_PROMPT : `${CAREER_SYSTEM_PROMPT}\n\n${CAREER_NO_SEARCH_NOTE}` });
}

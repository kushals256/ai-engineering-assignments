import "dotenv/config";
import { createApp } from "./app.js";
import { createShoppingAgent, createSearchTool } from "./agent.js";
import { createChatModel } from "../shared/llm.js";
import { listen } from "../shared/http.js";

// TavilySearch reads TAVILY_API_KEY. Without it the agent runs with no web
// search and every answer that needed search carries a disclosure note.
const searchTool = process.env.TAVILY_API_KEY ? createSearchTool() : null;
if (!searchTool) console.warn("TAVILY_API_KEY not set: web search disabled for this run.");
const agent = createShoppingAgent({ llm: createChatModel({ maxOutputTokens: 3000 }), searchTool });
listen(createApp({ agent }), Number(process.env.PORT_06) || 3006, "06 Shopping Advisor");

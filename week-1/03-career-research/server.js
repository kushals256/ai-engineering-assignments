import "dotenv/config";
import { createApp } from "./app.js";
import { createCareerAgent } from "./agent.js";
import { createChatModel, requireEnv } from "../shared/llm.js";
import { listen } from "../shared/http.js";

requireEnv("TAVILY_API_KEY"); // read by TavilySearch from the environment
const agent = createCareerAgent({ llm: createChatModel({ maxOutputTokens: 4096 }) });
listen(createApp({ agent }), Number(process.env.PORT_03) || 3003, "03 Career Research");

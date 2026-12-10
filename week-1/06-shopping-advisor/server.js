import "dotenv/config";
import { createApp } from "./app.js";
import { createShoppingAgent } from "./agent.js";
import { createChatModel, requireEnv } from "../shared/llm.js";
import { listen } from "../shared/http.js";

requireEnv("TAVILY_API_KEY");
const agent = createShoppingAgent({ llm: createChatModel({ maxOutputTokens: 3000 }) });
listen(createApp({ agent }), Number(process.env.PORT_06) || 3006, "06 Shopping Advisor");

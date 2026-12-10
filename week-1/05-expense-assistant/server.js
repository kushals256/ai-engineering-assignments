import "dotenv/config";
import { createApp } from "./app.js";
import { createExpenseAgents } from "./agent.js";
import { createExpenseStore } from "./expenses.js";
import { createChatModel } from "../shared/llm.js";
import { listen } from "../shared/http.js";

const agents = createExpenseAgents({ llm: createChatModel(), store: createExpenseStore() });
listen(createApp({ agents }), Number(process.env.PORT_05) || 3005, "05 Expense Assistant");

import "dotenv/config";
import { createApp } from "./app.js";
import { createHelpdeskAgent } from "./agent.js";
import { createChatModel } from "../shared/llm.js";
import { listen } from "../shared/http.js";

const agent = createHelpdeskAgent({ llm: createChatModel() });
listen(createApp({ agent }), Number(process.env.PORT_04) || 3004, "04 University Helpdesk");

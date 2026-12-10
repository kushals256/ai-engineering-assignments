import "dotenv/config";
import { createApp } from "./app.js";
import { createLlm } from "./config/llm.js";

const port = Number(process.env.PORT) || 8101;
createApp({ llm: createLlm() }).listen(port, () => console.log(`Memory tutor API on http://localhost:${port}`));

import "dotenv/config";
import { createApp } from "./app.js";
import { createChatModel } from "../shared/llm.js";
import { listen } from "../shared/http.js";

// Low temperature reduces variation; it does not guarantee identical grading.
const llm = createChatModel({ temperature: 0.1, maxOutputTokens: 800 });
listen(createApp({ llm }), Number(process.env.PORT_02) || 3002, "02 Interview Evaluator");

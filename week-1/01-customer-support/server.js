import "dotenv/config";
import { createApp } from "./app.js";
import { createReplyGenerator } from "./gemini.js";
import { listen } from "../shared/http.js";

const app = createApp({ generateReply: createReplyGenerator() });
listen(app, Number(process.env.PORT_01) || 3001, "01 Customer Support");

// Step 2 of the guide: a standalone harmless prompt to confirm the key and
// model work before building the API. Run: node 01-customer-support/connectivity-check.js
import "dotenv/config";
import { createReplyGenerator } from "./gemini.js";

const generate = createReplyGenerator();
const text = await generate({ systemInstruction: "Answer in one short sentence.", prompt: "Say hello to a new support team." });
console.log("Model reply:", text);

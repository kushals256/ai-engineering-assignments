import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createLlm } from "./services/llm.service.js";
import { createApp } from "./app.js";

const port = process.env.PORT || 8001;
try {
  const llm = createLlm(); // fails fast if the provider key is missing
  await connectDB();
  createApp({ llm }).listen(port, () => console.log("API listening on", port));
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}

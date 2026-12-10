import "dotenv/config";
import { createApp } from "./app.js";
import { createLlm } from "./config/llm.js";
import { connectDB } from "./config/db.js";

const port = Number(process.env.PORT) || 8103;
try {
  const llm = createLlm();
  await connectDB();
  createApp({ llm }).listen(port, () => console.log(`Persistent tutor API on http://localhost:${port}`));
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}

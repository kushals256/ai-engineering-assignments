import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createLlm } from "./services/llm.service.js";
import { createApp } from "./app.js";

try {
  const llm = await createLlm();
  await connectDB();
  const port = process.env.PORT || 8003;
  createApp({ llm }).listen(port, () => console.log("Project reviewer API listening on", port));
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}

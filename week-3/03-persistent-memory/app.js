import express from "express";
import cors from "cors";
import { createRouters } from "./routes/tutor.routes.js";

export function createApp({ llm, history }) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5176" }));
  app.use(express.json({ limit: "50kb" }));
  app.get("/", (req, res) => res.json({ message: "Persistent tutor API is running", storage: "MongoDB" }));
  const { tutor, conversations } = createRouters({ llm, history });
  app.use("/api/tutor", tutor);
  app.use("/api/conversations", conversations);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON" });
    console.error("Server error:", err.name);
    return res.status(500).json({ error: "Server error" });
  });
  return app;
}

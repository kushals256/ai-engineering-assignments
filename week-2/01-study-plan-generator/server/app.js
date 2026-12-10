import express from "express";
import cors from "cors";
import goals from "./routes/goals.js";
import plans from "./routes/plans.js";
import ai from "./routes/ai.js";

// Builds the Express app without connecting to MongoDB or listening.
// deps.llm: anything with `async invoke(messages)` (ChatGoogle in production, a stub in tests).
// deps.now: clock used for date checks (injectable so tests are deterministic).
export function createApp({ llm, now = () => new Date() } = {}) {
  const app = express();
  app.locals.llm = llm;
  app.locals.now = now;
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/", (req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", goals);
  app.use("/api/plans", plans);
  app.use("/api/ai", ai);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (
      err.name === "ValidationError" ||
      err.name === "CastError" ||
      err.status === 400
    )
      return res.status(400).json({ error: err.message });
    if (err.status === 413) return res.status(413).json({ error: "Request body too large" });
    console.error(err.name);
    res.status(500).json({ error: "Server error" });
  });
  return app;
}

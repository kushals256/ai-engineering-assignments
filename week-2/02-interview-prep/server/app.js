import express from "express";
import cors from "cors";
import profiles from "./routes/profiles.routes.js";
import practice from "./routes/practice.routes.js";
import { errorHandler, notFound } from "./middleware/errors.js";

// Builds the Express app with an injected chat model (real ChatGoogle or a test stub).
// Does not listen and does not need an API key.
export function createApp({ llm, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5174" } = {}) {
  const app = express();
  app.locals.llm = llm;
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/", (req, res) => res.json({ message: "Interview prep API is running" }));
  app.use("/api/profiles", profiles);
  app.use("/api/practice", practice);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

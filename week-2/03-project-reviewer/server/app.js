import express from "express";
import cors from "cors";
import rubrics from "./routes/rubrics.routes.js";
import submissions from "./routes/submissions.routes.js";
import reviews from "./routes/reviews.routes.js";
import { errorHandler, notFound } from "./middleware/errors.js";

// Builds the Express app with an injected chat model (real ChatGoogle or a test stub).
// Does not listen and does not need an API key.
export function createApp({ llm, clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5175" } = {}) {
  const app = express();
  app.locals.llm = llm;
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "100kb" }));
  app.get("/", (req, res) => res.json({ message: "Project reviewer API is running" }));
  app.use("/api/rubrics", rubrics);
  app.use("/api/submissions", submissions);
  app.use("/api/reviews", reviews);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

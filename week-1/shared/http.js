import express from "express";

// Express app with JSON parsing and a 400 for malformed JSON bodies.
export function createBaseApp() {
  const app = express();
  app.use(express.json({ limit: "50kb" }));
  return app;
}

// Must be registered after the routes.
export function finishApp(app) {
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed" || err.status === 400) {
      return res.status(400).json({ error: "Request body must be valid JSON" });
    }
    if (err.type === "entity.too.large") {
      return res.status(413).json({ error: "Request body too large" });
    }
    console.error("Unhandled error:", err.name);
    return res.status(500).json({ error: "Server error" });
  });
  return app;
}

export function isNonEmptyString(value, maxLength = 5000) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

// Validates a single natural-language prompt body: { prompt }.
export function validatePrompt(body, maxLength = 2000) {
  const { prompt } = body ?? {};
  if (!isNonEmptyString(prompt, maxLength)) {
    return { error: `prompt must be a non-empty string of at most ${maxLength} characters` };
  }
  return { value: prompt.trim() };
}

export function listen(app, port, label) {
  return app.listen(port, () => console.log(`${label} listening on http://localhost:${port}`));
}

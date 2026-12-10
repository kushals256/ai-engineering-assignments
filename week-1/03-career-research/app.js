import { createBaseApp, finishApp } from "../shared/http.js";
import { runAgent } from "../shared/agent.js";
import { collectSearchEvidence, annotateWithEvidence } from "../shared/evidence.js";
import { validateCareerRequest } from "./validation.js";
import { buildCareerPrompt } from "./prompt.js";

export function createApp({ agent }) {
  const app = createBaseApp();

  app.post("/career/analyze", async (req, res) => {
    const { value, errors } = validateCareerRequest(req.body);
    if (errors) return res.status(400).json({ error: "Invalid request", details: errors });

    try {
      const { text, messages } = await runAgent(agent, buildCareerPrompt(value), "career");
      const evidence = collectSearchEvidence(messages);
      console.log(`[career] searches=${evidence.calls} failed=${evidence.failures} urls=${evidence.urls.size}`);
      for (const url of evidence.urls) console.log(`[career] retrieved ${url}`);
      return res.json({ response: annotateWithEvidence(text, evidence) });
    } catch (error) {
      console.error("[career] agent call failed:", error.name, error.message);
      return res.status(502).json({ error: "AI service failed. Please try again later." });
    }
  });

  return finishApp(app);
}

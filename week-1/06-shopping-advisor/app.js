import { createBaseApp, finishApp, validatePrompt } from "../shared/http.js";
import { runAgent } from "../shared/agent.js";
import { collectSearchEvidence, annotateWithEvidence } from "../shared/evidence.js";

export function createApp({ agent }) {
  const app = createBaseApp();
  app.post("/shopping/chat", async (req, res) => {
    const { value, error } = validatePrompt(req.body);
    if (error) return res.status(400).json({ error });
    try {
      const { text, messages } = await runAgent(agent, value, "shopping");
      const evidence = collectSearchEvidence(messages);
      // Search is optional here: only flag failed searches and invented links.
      return res.json({ response: annotateWithEvidence(text, evidence, { requireSearch: false }) });
    } catch (err) {
      console.error("[shopping] agent call failed:", err.name, err.message);
      return res.status(502).json({ error: "AI service failed. Please try again later." });
    }
  });
  return finishApp(app);
}

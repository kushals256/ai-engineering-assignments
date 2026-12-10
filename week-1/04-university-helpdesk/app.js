import { createBaseApp, finishApp, validatePrompt } from "../shared/http.js";
import { respondWithAgent } from "../shared/agent.js";

export function createApp({ agent }) {
  const app = createBaseApp();
  app.post("/helpdesk/chat", async (req, res) => {
    const { value, error } = validatePrompt(req.body);
    if (error) return res.status(400).json({ error });
    return respondWithAgent(res, agent, value, "helpdesk");
  });
  return finishApp(app);
}

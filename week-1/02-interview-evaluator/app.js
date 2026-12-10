import { createBaseApp, finishApp } from "../shared/http.js";
import { messageText } from "../shared/text.js";
import { validateEvaluationRequest } from "./validation.js";
import { EVALUATOR_SYSTEM_PROMPT, buildEvaluationPrompt } from "./prompt.js";

// llm: a LangChain chat model (or a test stub with invoke()).
export function createApp({ llm }) {
  const app = createBaseApp();

  app.post("/interview/evaluate", async (req, res) => {
    const { value, errors } = validateEvaluationRequest(req.body);
    if (errors) return res.status(400).json({ error: "Invalid request", details: errors });

    try {
      const aiMessage = await llm.invoke([
        { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
        { role: "user", content: buildEvaluationPrompt(value) },
      ]);
      const text = messageText(aiMessage);
      if (!text) throw new Error("Empty model response");
      return res.json({ response: text });
    } catch (error) {
      console.error("LangChain call failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please try again later." });
    }
  });

  return finishApp(app);
}

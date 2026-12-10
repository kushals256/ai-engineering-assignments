import { createBaseApp, finishApp } from "../shared/http.js";
import { validateSupportRequest } from "./validation.js";
import { SUPPORT_SYSTEM_PROMPT, buildSupportPrompt } from "./prompt.js";

// generateReply({ systemInstruction, prompt }) -> Promise<string>
// is injected so tests can run without a Gemini key.
export function createApp({ generateReply }) {
  const app = createBaseApp();

  app.post("/support/reply", async (req, res) => {
    const { value, errors } = validateSupportRequest(req.body);
    if (errors) return res.status(400).json({ error: "Invalid request", details: errors });

    try {
      const text = (await generateReply({
        systemInstruction: SUPPORT_SYSTEM_PROMPT,
        prompt: buildSupportPrompt(value),
      }))?.trim();
      if (!text) throw new Error("Empty model response");
      return res.json({ response: text });
    } catch (error) {
      console.error("Gemini call failed:", error.message);
      return res.status(502).json({ error: "AI service failed. Please try again later." });
    }
  });

  return finishApp(app);
}

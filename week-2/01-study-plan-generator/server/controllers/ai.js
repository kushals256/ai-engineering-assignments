import { STUDY_ASSISTANT_SYSTEM_PROMPT } from "../prompts/ChatSystemPrompt.js";
import { getHistory, addMessage } from "../services/memory.service.js";

// Plan generation moved to controllers/aiPlans.js (preview + confirm).

export async function chat(req, res) {
  // Extract the user's prompt.
  const { prompt , conversationId } = req.body ?? {};

  const userMessage = prompt

  // STEP 3 — Validate incoming input.
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({
      error: "A non-empty prompt is required",
    });
  }

  try {
    // STEP 4 — Send the prompt to Gemini through LangChain.
    let history = getHistory(conversationId)

    const messages = [
      { role: 'system', content: STUDY_ASSISTANT_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: prompt }
    ]

    const result = await req.app.locals.llm.invoke(messages);

    // STEP 5 — Extract the generated text.
    const answer = result.text ?? "";

    addMessage(conversationId , 'user', userMessage)
    addMessage(conversationId , 'system', answer)

    // STEP 6 — Return the response to the client.
    return res.json({
      response: answer,
    });

  } catch (error) {
    console.error("LangChain call failed:", error.message);

    return res.status(502).json({
      error: "AI service failed",
    });
  }
}

// Identify the Gaps


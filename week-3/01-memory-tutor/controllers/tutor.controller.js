import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { generateReply } from "../services/llm.service.js";
import { getSharedHistory, appendSharedTurn, resetSharedHistory } from "../services/arrayMemory.service.js";
import { validateConversationId, validatePrompt } from "./validation.js";

function providerFailure(res, error) {
  console.error("Model call failed:", error.name);
  return res.status(502).json({ error: "AI service failed. Please try again." });
}

export function createTutorController({ llm, memory }) {
  // Stage 1: stateless. Only the system prompt and the current message.
  async function statelessChat(req, res) {
    const { prompt } = req.body ?? {};
    const err = validatePrompt(prompt);
    if (err) return res.status(400).json({ error: err });
    try {
      const response = await generateReply(llm, [
        { role: "system", content: TUTOR_SYSTEM_PROMPT },
        { role: "user", content: prompt.trim() },
      ], "stateless");
      return res.json({ response });
    } catch (error) {
      return providerFailure(res, error);
    }
  }

  // Stage 2: one global array. Works for one user, leaks between chats.
  async function arrayChat(req, res) {
    const { prompt } = req.body ?? {};
    const err = validatePrompt(prompt);
    if (err) return res.status(400).json({ error: err });
    try {
      const text = prompt.trim();
      const response = await generateReply(llm, [
        { role: "system", content: TUTOR_SYSTEM_PROMPT },
        ...getSharedHistory(),
        { role: "user", content: text },
      ], "global-array");
      appendSharedTurn(text, response);
      return res.json({ response, sharedHistoryLength: getSharedHistory().length });
    } catch (error) {
      return providerFailure(res, error);
    }
  }

  function resetArray(req, res) {
    resetSharedHistory();
    return res.status(204).end();
  }

  // Stage 3: Map keyed by conversation ID.
  async function chat(req, res) {
    const { conversationId, prompt } = req.body ?? {};
    const err = validateConversationId(conversationId) ?? validatePrompt(prompt);
    if (err) return res.status(400).json({ error: err });

    const text = prompt.trim();
    // History is read BEFORE generation and the current prompt is added only
    // to this request's messages, so it appears exactly once.
    const messages = [
      { role: "system", content: TUTOR_SYSTEM_PROMPT },
      ...memory.getHistory(conversationId),
      { role: "user", content: text },
    ];
    let response;
    try {
      response = await generateReply(llm, messages, `conversation ${conversationId}`);
    } catch (error) {
      return providerFailure(res, error); // history unchanged
    }
    memory.appendTurn(conversationId, text, response);
    return res.json({ conversationId, response });
  }

  function clearConversation(req, res) {
    const err = validateConversationId(req.params.id);
    if (err) return res.status(400).json({ error: err });
    memory.clear(req.params.id);
    return res.status(204).end();
  }

  return { statelessChat, arrayChat, resetArray, chat, clearConversation };
}

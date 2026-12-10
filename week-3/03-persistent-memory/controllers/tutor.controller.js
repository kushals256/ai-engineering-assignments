import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { generateReply } from "../services/llm.service.js";
import * as defaultHistory from "../services/history.service.js";
import { validateConversationId, validatePrompt } from "./validation.js";

function dbFailure(res, error) {
  console.error("Database error:", error.name);
  return res.status(500).json({ error: "Database error. Please try again." });
}

export function createTutorController({ llm, history = defaultHistory }) {
  // Same request/response contract as the Map version.
  async function chat(req, res) {
    const { conversationId, prompt } = req.body ?? {};
    const err = validateConversationId(conversationId) ?? validatePrompt(prompt);
    if (err) return res.status(400).json({ error: err });
    const text = prompt.trim();

    let past;
    try {
      past = await history.getHistory(conversationId);
    } catch (error) {
      return dbFailure(res, error);
    }

    let response;
    try {
      response = await generateReply(llm, [
        { role: "system", content: TUTOR_SYSTEM_PROMPT },
        ...past,
        { role: "user", content: text },
      ], `conversation ${conversationId}`);
    } catch (error) {
      console.error("Model call failed:", error.name);
      return res.status(502).json({ error: "AI service failed. Please try again." });
    }

    try {
      await history.saveTurn(conversationId, text, response); // awaited before success
    } catch (error) {
      return dbFailure(res, error);
    }
    return res.json({ conversationId, response });
  }

  async function clearConversation(req, res) {
    const err = validateConversationId(req.params.id);
    if (err) return res.status(400).json({ error: err });
    try {
      await history.deleteConversation(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return dbFailure(res, error);
    }
  }

  // History API: plain database reads, no model call.
  async function listConversations(req, res) {
    try {
      return res.json(await history.listConversations());
    } catch (error) {
      return dbFailure(res, error);
    }
  }

  async function getMessages(req, res) {
    const { id } = req.params;
    const err = validateConversationId(id);
    if (err) return res.status(400).json({ error: err });
    try {
      if (!(await history.conversationExists(id))) return res.status(404).json({ error: "Conversation not found" });
      return res.json({ conversationId: id, messages: await history.getHistory(id) });
    } catch (error) {
      return dbFailure(res, error);
    }
  }

  return { chat, clearConversation, listConversations, getMessages };
}

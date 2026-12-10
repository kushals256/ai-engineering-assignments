import { Router } from "express";
import { createTutorController } from "../controllers/tutor.controller.js";

export function createRouters(deps) {
  const c = createTutorController(deps);
  const tutor = Router();
  tutor.post("/chat", c.chat);
  tutor.delete("/conversations/:id", c.clearConversation);
  const conversations = Router();
  conversations.get("/", c.listConversations);
  conversations.get("/:id/messages", c.getMessages);
  return { tutor, conversations };
}

import { Router } from "express";
import { createTutorController } from "../controllers/tutor.controller.js";

export function createTutorRouter(deps) {
  const c = createTutorController(deps);
  const router = Router();
  router.post("/stateless", c.statelessChat);          // milestone 1
  router.post("/array-demo", c.arrayChat);             // milestone 2
  router.delete("/array-demo", c.resetArray);
  router.post("/chat", c.chat);                        // milestone 3 (final)
  router.delete("/conversations/:id", c.clearConversation);
  return router;
}

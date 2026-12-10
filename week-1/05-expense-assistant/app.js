import { createBaseApp, finishApp, validatePrompt } from "../shared/http.js";
import { respondWithAgent } from "../shared/agent.js";

// agents: { readOnly, withWrite }. Authorization to modify data is decided
// here in application code (confirmAddExpense === true), not by the model.
export function createApp({ agents }) {
  const app = createBaseApp();
  app.post("/expenses/chat", async (req, res) => {
    const { value, error } = validatePrompt(req.body);
    if (error) return res.status(400).json({ error });
    const { confirmAddExpense } = req.body;
    if (confirmAddExpense !== undefined && typeof confirmAddExpense !== "boolean") {
      return res.status(400).json({ error: "confirmAddExpense must be a boolean when provided" });
    }
    const agent = confirmAddExpense === true ? agents.withWrite : agents.readOnly;
    return respondWithAgent(res, agent, value, "expenses");
  });
  return finishApp(app);
}

import { createAgent } from "langchain";
import { createExpenseTools, createAddExpenseTool } from "./tools.js";

const BASE_PROMPT = `
You are a personal budgeting assistant. All amounts are INR for one month.

- Every number you state (totals, category amounts, remaining budget, over/under amounts)
  must come from a tool result. Do not do arithmetic yourself; if you need a calculation
  about a proposed purchase, call get_budget_status with proposedAmount.
- Combined questions may need several tool calls.
- If a category is not found, say no expenses are recorded for it. Do not guess.
- Keep facts (from tools) separate from advice. Advice must refer to the actual
  breakdown (e.g. the highest categories), and is a suggestion, not a fact.
- Format amounts like "INR 13,500". Reply in short plain text.
`.trim();

const READ_ONLY_NOTE = "You cannot add or change expenses. If asked to, explain that the user must explicitly authorize changes (confirmAddExpense: true).";
const WRITE_NOTE = "The user has authorized adding expenses for this request. Use add_expense only for an expense the user explicitly asked to record.";

export function createExpenseAgents({ llm, store }) {
  const readTools = createExpenseTools(store);
  return {
    readOnly: createAgent({ model: llm, tools: readTools, systemPrompt: `${BASE_PROMPT}\n- ${READ_ONLY_NOTE}` }),
    withWrite: createAgent({ model: llm, tools: [...readTools, createAddExpenseTool(store)], systemPrompt: `${BASE_PROMPT}\n- ${WRITE_NOTE}` }),
  };
}

import { tool } from "langchain";
import { z } from "zod";

function logged(name, input, result) {
  console.log(`[tool] ${name} ${JSON.stringify(input)} -> ${JSON.stringify(result)}`);
  return JSON.stringify(result);
}

// Four independent read-only tools over one expense store.
export function createExpenseTools(store) {
  const getTotal = tool(
    async (input) => logged("get_total_expenses", input, { currency: "INR", totalSpent: store.total() }),
    {
      name: "get_total_expenses",
      description: "Get the total amount spent this month across all categories, in INR.",
      schema: z.object({}),
    },
  );

  const getCategory = tool(
    async (input) => logged("get_category_expenses", input, store.categoryTotal(input.category)),
    {
      name: "get_category_expenses",
      description: "Get the total spent in ONE category (e.g. food, travel). Returns found=false if no expenses exist for that category.",
      schema: z.object({ category: z.string().min(1).max(50).describe("Expense category name, e.g. food") }),
    },
  );

  const getBreakdown = tool(
    async (input) => logged("get_expense_breakdown", input, store.breakdown()),
    {
      name: "get_expense_breakdown",
      description: "Get spending grouped by category, sorted from highest to lowest, including which category is highest. Use for 'where am I spending the most' and for saving suggestions.",
      schema: z.object({}),
    },
  );

  const getBudget = tool(
    async (input) => logged("get_budget_status", input, store.budgetStatus(input.proposedAmount ?? undefined)),
    {
      name: "get_budget_status",
      description:
        "Get the monthly budget, total spent and remaining balance in INR. Pass proposedAmount to check whether an additional purchase fits; the result then includes remainingAfterProposed and exceedsBudgetBy.",
      schema: z.object({
        proposedAmount: z.number().positive().finite().nullable().optional().describe("Optional extra spend in INR to evaluate"),
      }),
    },
  );

  return [getTotal, getCategory, getBreakdown, getBudget];
}

// Bonus: write tool. Only registered on the agent used when the client has
// explicitly authorized changes for this request (see app.js).
export function createAddExpenseTool(store) {
  return tool(
    async (input) => {
      try {
        return logged("add_expense", input, { added: true, expense: store.add(input), budget: store.budgetStatus() });
      } catch (error) {
        return logged("add_expense", input, { added: false, error: error.message });
      }
    },
    {
      name: "add_expense",
      description: "Record a new expense in the in-memory list (resets on server restart). Only use when the user clearly asks to add/record an expense.",
      schema: z.object({
        category: z.string().min(1).max(50).describe("Expense category, e.g. food"),
        amount: z.number().positive().finite().describe("Amount in INR, greater than 0"),
      }),
    },
  );
}

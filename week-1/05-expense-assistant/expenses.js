import { starterExpenses, monthlyBudget } from "./data.js";

// Deterministic business logic. All arithmetic happens here, never in the LLM.
// The store copies the starter data so required read-only functions never
// mutate it; the optional add() only changes this in-memory copy (lost on restart).
export function createExpenseStore({ expenses = starterExpenses, budget = monthlyBudget } = {}) {
  const items = expenses.map((e) => ({ ...e }));
  const normalize = (c) => String(c).trim().toLowerCase();

  function total() {
    return items.reduce((sum, e) => sum + e.amount, 0);
  }

  function breakdown() {
    const byCategory = items.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount;
      return acc;
    }, {});
    const categories = Object.entries(byCategory)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
    const top = categories[0]?.amount;
    return {
      currency: "INR",
      categories,
      highest: categories.filter((c) => c.amount === top).map((c) => c.category),
      total: total(),
    };
  }

  function categoryTotal(category) {
    const key = normalize(category);
    const matches = items.filter((e) => e.category === key);
    if (!matches.length) {
      return { found: false, category: key, message: `No expenses recorded for category "${key}".`, knownCategories: [...new Set(items.map((e) => e.category))] };
    }
    return { found: true, category: key, currency: "INR", amount: matches.reduce((s, e) => s + e.amount, 0), transactions: matches.length };
  }

  function budgetStatus(proposedAmount) {
    const spent = total();
    const remaining = budget - spent;
    const status = { currency: "INR", monthlyBudget: budget, totalSpent: spent, remaining };
    if (proposedAmount !== undefined) {
      const after = remaining - proposedAmount;
      status.proposedAmount = proposedAmount;
      status.remainingAfterProposed = after;
      status.withinBudget = after >= 0;
      if (after < 0) status.exceedsBudgetBy = -after;
    }
    return status;
  }

  function add({ category, amount }) {
    if (!(typeof amount === "number" && Number.isFinite(amount) && amount > 0)) {
      throw new RangeError("amount must be a positive finite number");
    }
    const key = normalize(category);
    if (!key) throw new RangeError("category is required");
    const expense = { id: Math.max(0, ...items.map((e) => e.id)) + 1, category: key, amount };
    items.push(expense);
    return expense;
  }

  return { total, breakdown, categoryTotal, budgetStatus, add, list: () => items.map((e) => ({ ...e })) };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { createExpenseStore } from "../05-expense-assistant/expenses.js";
import { createExpenseTools } from "../05-expense-assistant/tools.js";
import { createExpenseAgents } from "../05-expense-assistant/agent.js";
import { createApp } from "../05-expense-assistant/app.js";
import { starterExpenses } from "../05-expense-assistant/data.js";
import { ScriptedChatModel, toolCall, toolCalls, startApp } from "./helpers.js";

test("calculations match the reference table", () => {
  const s = createExpenseStore();
  assert.equal(s.total(), 13500);
  assert.deepEqual(
    Object.fromEntries(s.breakdown().categories.map((c) => [c.category, c.amount])),
    { shopping: 5500, food: 2200, entertainment: 2200, travel: 1800, utilities: 1800 },
  );
  assert.deepEqual(s.breakdown().highest, ["shopping"]);
  assert.equal(s.categoryTotal("Food ").amount, 2200);
  assert.equal(s.budgetStatus().remaining, 6500);
});

test("proposed INR 8,000 exceeds the budget by INR 1,500", () => {
  const r = createExpenseStore().budgetStatus(8000);
  assert.equal(r.withinBudget, false);
  assert.equal(r.exceedsBudgetBy, 1500);
});

test("unknown category, empty data and over-budget cases", () => {
  assert.equal(createExpenseStore().categoryTotal("rent").found, false);
  const empty = createExpenseStore({ expenses: [] });
  assert.equal(empty.total(), 0);
  assert.deepEqual(empty.breakdown().highest, []);
  assert.equal(createExpenseStore({ expenses: [{ id: 1, category: "x", amount: 25000 }] }).budgetStatus().remaining, -5000);
});

test("read-only tools never mutate the starter data", async () => {
  const before = JSON.stringify(starterExpenses);
  const tools = createExpenseTools(createExpenseStore());
  for (const t of tools) await t.invoke(t.name === "get_category_expenses" ? { category: "food" } : {});
  assert.equal(JSON.stringify(starterExpenses), before);
  assert.equal(tools.length, 4);
});

async function ask(body, steps, store = createExpenseStore()) {
  const llm = new ScriptedChatModel(steps);
  const c = await startApp(createApp({ agents: createExpenseAgents({ llm, store }) }));
  const r = await c.post("/expenses/chat", body);
  await c.close();
  return { r, llm, store };
}

test("combined question runs two tools; numbers reach the model from JavaScript", async () => {
  const { r, llm } = await ask({ prompt: "Where am I spending the most and how much budget is left?" }, [
    toolCalls([["get_expense_breakdown", {}], ["get_budget_status", {}]]),
    "Shopping is highest at INR 5,500. INR 6,500 remains.",
  ]);
  assert.equal(r.status, 200);
  const toolText = llm.calls[1].filter((m) => m.getType() === "tool").map((m) => m.content).join(" ");
  assert.match(toolText, /"highest":\["shopping"\]/);
  assert.match(toolText, /"remaining":6500/);
});

test("bonus: add_expense is not available without explicit authorization", async () => {
  const { llm, store } = await ask({ prompt: "Add 500 for food" }, [toolCall("add_expense", { category: "food", amount: 500 }), "done"]);
  assert.equal(store.total(), 13500, "store unchanged");
  const toolMsg = llm.calls[1].find((m) => m.getType() === "tool");
  assert.match(toolMsg.content, /not a valid tool|not found|Error/i);
});

test("bonus: add_expense works with confirmAddExpense=true and validates amount", async () => {
  const store = createExpenseStore();
  await ask({ prompt: "Add 500 for food", confirmAddExpense: true }, [toolCall("add_expense", { category: "food", amount: 500 }), "Added."], store);
  assert.equal(store.total(), 14000);
  assert.throws(() => store.add({ category: "food", amount: -5 }), RangeError);
  assert.throws(() => store.add({ category: "food", amount: Infinity }), RangeError);
});

test("400 for bad input, 502 for failures", async () => {
  assert.equal((await ask({ prompt: " " }, [])).r.status, 400);
  assert.equal((await ask({ prompt: "x", confirmAddExpense: "yes" }, [])).r.status, 400);
  assert.equal((await ask({ prompt: "x" }, [new Error("down")])).r.status, 502);
});

test("budget tool treats proposedAmount null (sent by some models) as not given", async () => {
  const [, , , budget] = createExpenseTools(createExpenseStore());
  assert.equal(JSON.parse(await budget.invoke({ proposedAmount: null })).remaining, 6500);
});

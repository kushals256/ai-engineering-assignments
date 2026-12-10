# 05 - AI Smart Expense Assistant

A multi-tool agent over fictional monthly expenses (INR). All arithmetic is in JavaScript; the model only chooses tools and explains the results.

Run: `npm run start:05` (port 3005).

## API

`POST /expenses/chat` `{ "prompt": "Where am I spending the most money and how much budget is left?" }`

Optional bonus field `confirmAddExpense: true` allows the `add_expense` tool for that request.

## Tools (`tools.js`, logic in `expenses.js`)

| Tool | Input | Output |
|---|---|---|
| `get_total_expenses` | `{}` | total spent |
| `get_category_expenses` | `{ category }` | category total, or `found: false` |
| `get_expense_breakdown` | `{}` | totals by category, sorted, plus the highest |
| `get_budget_status` | `{ proposedAmount? }` | budget, spent, remaining; with a proposed amount also `exceedsBudgetBy` |
| `add_expense` (bonus) | `{ category, amount }` | adds to the in-memory copy |

`get_budget_status` takes an optional `proposedAmount` so "Can I spend another INR 8,000?" is answered by code (exceeds by INR 1,500), not by model arithmetic.

## Reference values (checked by automated tests)

Food 2,200 · Travel 1,800 · Shopping 5,500 · Entertainment 2,200 · Utilities 1,800 · Total 13,500 · Remaining 6,500.

## Bonus: authorization in code, not in the prompt

The server builds two agents. Without `confirmAddExpense: true` the read-only agent is used, and `add_expense` does not exist for that request, so the model cannot call it even if asked. With the flag, the write agent is used, and the tool still rejects zero, negative or non-finite amounts. Data lives in memory: a restart resets it to the starter list. The starter array is frozen and never mutated.

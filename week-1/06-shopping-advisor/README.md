# 06 - AI Shopping Advisor and Market Comparison Agent

One agent with three catalogue tools, a bonus bundle-price tool, and Tavily for external research.

Run: `npm run start:06` (port 3006). Needs `GEMINI_API_KEY` and `TAVILY_API_KEY`.

## API

`POST /shopping/chat` `{ "prompt": "I am a student looking for a laptop within 60000 with at least 16GB RAM. What should I buy?" }`

## Tools

| Tool | Type | Notes |
|---|---|---|
| `search_product` | custom | exact then partial name match; several matches are returned as candidates |
| `filter_products` | custom | category, inclusive `maxPrice`, numeric `minRamGB` (`"16GB"` -> 16; accessories without RAM are excluded when RAM is required). Out-of-stock items are returned and flagged `inStock: false` |
| `check_stock` | custom | availability for one product |
| `calculate_bundle_price` | custom (bonus) | exact total for products x quantities, optional budget check, stock problems |
| `tavily_search` | external | only for market research or comparisons |

## Rules and checks

- Filtering, stock and totals are JavaScript. Recommending and explaining are the model's job.
- The prompt forbids recommending stock-0 products as buyable and requires "Our store" vs "Online" labels with retrieved links.
- In code: any URL in the answer that Tavily did not return is flagged as unverified, and a failed search is disclosed.
- No exact like-for-like claim: our catalogue has no model numbers, so the agent must say the variant may differ.

## Acceptance tests

| Prompt | Expected |
|---|---|
| Price of MacBook Air? | INR 90,000 via `search_product`; no web search (automated test) |
| Laptops <= INR 60,000 | Lenovo, ASUS, Dell (Dell out of stock) |
| Is Dell Inspiron available? | Out of stock |
| Available 16GB laptop <= 60,000 | ASUS Vivobook |
| Compare ASUS with online prices | Internal tool + Tavily (automated test with fake search) |
| Laptop + accessories <= 60,000 | Several lookups + `calculate_bundle_price` |
| What is an operating system? | Direct answer, no tools |

Live responses: `npm run smoke` -> `evidence/06.md`.

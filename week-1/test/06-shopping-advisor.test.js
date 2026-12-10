import { test } from "node:test";
import assert from "node:assert/strict";
import { searchProduct, filterProducts, checkStock, calculateBundle, ramInGB } from "../06-shopping-advisor/catalog.js";
import { filterProductsTool } from "../06-shopping-advisor/tools.js";
import { createShoppingAgent } from "../06-shopping-advisor/agent.js";
import { createApp } from "../06-shopping-advisor/app.js";
import { ScriptedChatModel, toolCall, fakeSearchTool, startApp } from "./helpers.js";

test("search_product: exact, case-insensitive, unknown and ambiguous", () => {
  assert.equal(searchProduct("macbook air").product.price, 90000);
  assert.equal(searchProduct("Pixel Phone").found, false);
  assert.equal(searchProduct("o").ambiguous, true);
});

test("filter: maxPrice is inclusive and out-of-stock items are flagged, not hidden", () => {
  const r = filterProducts({ category: "laptop", maxPrice: 60000 });
  assert.deepEqual(r.products.map((p) => p.name), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  assert.equal(r.products.find((p) => p.name === "Dell Inspiron").inStock, false);
});

test("filter: RAM comparison is numeric; accessories without RAM excluded by minRamGB", () => {
  const r = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.deepEqual(r.products.map((p) => p.name), ["ASUS Vivobook", "Dell Inspiron"]);
  assert.equal(r.products.filter((p) => p.inStock).map((p) => p.name)[0], "ASUS Vivobook");
  assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
  assert.equal(ramInGB({ ram: "16GB" }), 16);
  assert.equal(filterProducts({ category: "laptop", minRamGB: 32 }).count, 0);
});

test("check_stock: Dell Inspiron is out of stock", () => {
  assert.equal(checkStock("Dell Inspiron").availability, "Out of stock");
});

test("bonus bundle: exact total and budget check", () => {
  const r = calculateBundle({ items: [{ productName: "ASUS Vivobook", quantity: 1 }, { productName: "Logitech Mouse", quantity: 2 }], budget: 60000 });
  assert.equal(r.total, 58000);
  assert.equal(r.withinBudget, true);
  assert.equal(calculateBundle({ items: [{ productName: "Dell Inspiron", quantity: 1 }] }).problems.length, 1);
});

test("tool schema rejects negative budgets", async () => {
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", maxPrice: -1 }));
});

async function ask(prompt, steps, search = fakeSearchTool({ results: [{ url: "https://shop.example.com/asus", content: "ASUS Vivobook 16GB INR 52,990" }] })) {
  const llm = new ScriptedChatModel(steps);
  const c = await startApp(createApp({ agent: createShoppingAgent({ llm, searchTool: search }) }));
  const r = await c.post("/shopping/chat", { prompt });
  await c.close();
  return { r, llm, search };
}

test("internal lookup does not touch web search", async () => {
  const { r, search } = await ask("Price of MacBook Air?", [toolCall("search_product", { productName: "MacBook Air" }), "Our store price is INR 90,000."]);
  assert.equal(r.status, 200);
  assert.equal(search.calls.length, 0);
  assert.ok(!r.body.response.includes("Note:"));
});

test("comparison uses internal tool and Tavily; retrieved links are not flagged", async () => {
  const { r, search, llm } = await ask("Compare ASUS Vivobook with online prices", [
    toolCall("search_product", { productName: "ASUS Vivobook" }),
    toolCall("tavily_search", { query: "ASUS Vivobook 16GB price India" }),
    "Our store: INR 55,000. Online: about INR 52,990 (https://shop.example.com/asus). The exact variant may differ.",
  ]);
  assert.equal(search.calls.length, 1);
  assert.ok(!r.body.response.includes("unverified"), r.body.response);
  assert.equal(llm.calls.length, 3);
});

test("general question answered directly; 400 and 502 paths", async () => {
  const { r, llm } = await ask("What is an operating system?", ["An operating system manages hardware..."]);
  assert.equal(r.status, 200);
  assert.equal(llm.calls.length, 1);
  assert.equal((await ask("", [])).r.status, 400);
  assert.equal((await ask("hi", [new Error("x")])).r.status, 502);
});

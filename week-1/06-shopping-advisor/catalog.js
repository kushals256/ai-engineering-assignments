import { products } from "./data.js";

const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");

// "16GB" -> 16. Products without a RAM field (accessories) return null.
export function ramInGB(product) {
  const match = /^(\d+(?:\.\d+)?)\s*gb$/i.exec(product.ram ?? "");
  return match ? Number(match[1]) : null;
}

function view(p) {
  return { ...p, currency: "INR", ramGB: ramInGB(p), inStock: p.stock > 0, availability: p.stock > 0 ? `in stock (${p.stock} units)` : "out of stock" };
}

// Exact name match first, then partial match. Several partial matches are
// returned as candidates so the agent can ask which one the user means.
export function findProducts(productName) {
  const q = norm(productName);
  const exact = products.filter((p) => norm(p.name) === q);
  if (exact.length) return exact;
  return products.filter((p) => norm(p.name).includes(q) || q.includes(norm(p.name)));
}

export function searchProduct(productName) {
  const matches = findProducts(productName);
  if (!matches.length) return { found: false, message: `No product named "${productName}" in our store.` };
  if (matches.length > 1) return { found: false, ambiguous: true, candidates: matches.map((p) => p.name) };
  return { found: true, product: view(matches[0]) };
}

// maxPrice is inclusive. minRamGB excludes products with no RAM spec.
// Out-of-stock items are returned with stock metadata, never hidden, so the
// agent can mention them as unavailable.
export function filterProducts({ category, maxPrice, minRamGB }) {
  const cat = norm(category);
  const matches = products
    .filter((p) => p.category === cat)
    .filter((p) => maxPrice === undefined || p.price <= maxPrice)
    .filter((p) => minRamGB === undefined || (ramInGB(p) ?? -1) >= minRamGB)
    .sort((a, b) => a.price - b.price)
    .map(view);
  return {
    category: cat,
    filters: { maxPrice: maxPrice ?? null, minRamGB: minRamGB ?? null },
    count: matches.length,
    products: matches,
    knownCategories: [...new Set(products.map((p) => p.category))],
  };
}

export function checkStock(productName) {
  const result = searchProduct(productName);
  if (!result.found) return result;
  const { name, stock, inStock } = result.product;
  return { found: true, name, stock, inStock, availability: inStock ? `In stock: ${stock} units` : "Out of stock" };
}

// Bonus: deterministic combined price and budget check.
export function calculateBundle({ items, budget }) {
  const lines = [];
  const problems = [];
  for (const { productName, quantity } of items) {
    const result = searchProduct(productName);
    if (!result.found) {
      problems.push(result.ambiguous ? `"${productName}" is ambiguous: ${result.candidates.join(", ")}` : `"${productName}" is not in the catalogue`);
      continue;
    }
    const p = result.product;
    if (p.stock < quantity) problems.push(`${p.name}: requested ${quantity}, only ${p.stock} in stock`);
    lines.push({ name: p.name, unitPrice: p.price, quantity, lineTotal: p.price * quantity, inStock: p.stock >= quantity });
  }
  const total = lines.reduce((s, l) => s + l.lineTotal, 0);
  const out = { currency: "INR", lines, total, problems };
  if (budget !== undefined) {
    out.budget = budget;
    out.withinBudget = total <= budget;
    out.difference = budget - total;
  }
  return out;
}

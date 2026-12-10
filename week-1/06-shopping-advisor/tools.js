import { tool } from "langchain";
import { z } from "zod";
import { searchProduct, filterProducts, checkStock, calculateBundle } from "./catalog.js";

function logged(name, input, result) {
  console.log(`[tool] ${name} ${JSON.stringify(input)} -> ${JSON.stringify(result).slice(0, 200)}`);
  return JSON.stringify(result);
}

export const searchProductTool = tool(
  async (input) => logged("search_product", input, searchProduct(input.productName)),
  {
    name: "search_product",
    description: "Look up ONE product in OUR store by name. Returns store price (INR), specs and stock.",
    schema: z.object({ productName: z.string().min(1).max(100).describe("Product name, e.g. MacBook Air") }),
  },
);

export const filterProductsTool = tool(
  async (input) => logged("filter_products", input, filterProducts({ category: input.category, maxPrice: input.maxPrice ?? undefined, minRamGB: input.minRamGB ?? undefined })),
  {
    name: "filter_products",
    description:
      "Filter OUR store catalogue by category (laptop, accessories) with an optional inclusive maximum price in INR and optional minimum RAM in GB. Results include stock; out-of-stock items are included and flagged.",
    schema: z.object({
      category: z.string().min(1).max(50).describe("laptop or accessories"),
      maxPrice: z.number().nonnegative().finite().nullable().optional().describe("Inclusive maximum price in INR"),
      minRamGB: z.number().positive().max(1024).nullable().optional().describe("Minimum RAM in GB, e.g. 16"),
    }),
  },
);

export const checkStockTool = tool(
  async (input) => logged("check_stock", input, checkStock(input.productName)),
  {
    name: "check_stock",
    description: "Check whether ONE product in OUR store is available to buy right now.",
    schema: z.object({ productName: z.string().min(1).max(100) }),
  },
);

export const bundlePriceTool = tool(
  async (input) => logged("calculate_bundle_price", input, calculateBundle({ items: input.items, budget: input.budget ?? undefined })),
  {
    name: "calculate_bundle_price",
    description: "Calculate the exact combined store price of several products with quantities and optionally compare with a budget in INR. Use this instead of adding prices yourself.",
    schema: z.object({
      items: z
        .array(z.object({ productName: z.string().min(1).max(100), quantity: z.number().int().min(1).max(20) }))
        .min(1)
        .max(10),
      budget: z.number().nonnegative().finite().nullable().optional(),
    }),
  },
);

export const storeTools = [searchProductTool, filterProductsTool, checkStockTool, bundlePriceTool];

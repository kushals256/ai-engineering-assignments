import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Default backend: Assignment 01 (Map memory, port 8101).
// npm run dev:persistent points to Assignment 03 (MongoDB, port 8103).
const target = process.env.VITE_API_TARGET || "http://localhost:8101";

export default defineConfig({
  plugins: [react()],
  server: { port: 5176, strictPort: true, proxy: { "/api": target } },
});

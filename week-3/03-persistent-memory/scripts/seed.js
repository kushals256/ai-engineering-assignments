// Inserts two small synthetic conversations so the history API and the
// React chat list have something to show. Safe to run more than once.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { saveTurn, deleteConversation } from "../services/history.service.js";

await connectDB();
const seed = {
  "seed-closures": [
    ["Explain closures with a tiny example.", "A closure is a function that remembers variables from where it was created. function counter(){ let n = 0; return () => ++n; }"],
    ["Simplify that.", "The inner function keeps using n even after counter() has finished."],
  ],
  "seed-react": [["What does useState return?", "An array with the current value and a setter function."]],
};
for (const [id, turns] of Object.entries(seed)) {
  await deleteConversation(id);
  for (const [q, a] of turns) await saveTurn(id, q, a);
}
console.log("Seeded synthetic conversations:", Object.keys(seed).join(", "));
await mongoose.disconnect();

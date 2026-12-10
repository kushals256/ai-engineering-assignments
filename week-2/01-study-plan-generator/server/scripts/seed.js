import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";
import { reactGoalData } from "../seed/reactGoal.js";

try {
  await connectDB();
  const goal = await StudyGoal.create(reactGoalData());
  console.log("Seeded React goal");
  console.log("  goalId:  ", goal._id.toString());
  console.log("  deadline:", goal.deadline.toISOString().slice(0, 10));
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

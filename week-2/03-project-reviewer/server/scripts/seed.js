import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { mockRubric, submissionWithCode, submissionSummaryOnly } from "./seed-data.js";

await connectDB();
const rubric = await Rubric.findOneAndUpdate({ title: mockRubric.title }, { $set: mockRubric }, { upsert: true, new: true, runValidators: true });
console.log("Rubric:", rubric.title, rubric._id.toString());
for (const s of [submissionWithCode, submissionSummaryOnly]) {
  const doc = await Submission.findOneAndUpdate(
    { projectName: s.projectName },
    { $set: { ...s, rubricId: rubric._id }, $setOnInsert: { status: "pending" } },
    { upsert: true, new: true, runValidators: true },
  );
  console.log("Submission:", doc.projectName, doc._id.toString(), doc.status);
}
await mongoose.disconnect();

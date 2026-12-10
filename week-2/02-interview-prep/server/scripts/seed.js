import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import InterviewProfile from "../models/InterviewProfile.js";

const profiles = [
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Backend Developer", experienceLevel: "Beginner", topics: ["Node.js", "Express", "REST APIs", "MongoDB"] },
];

await connectDB();
for (const p of profiles) {
  const doc = await InterviewProfile.findOneAndUpdate(
    { role: p.role, experienceLevel: p.experienceLevel },
    { $set: p },
    { upsert: true, new: true, runValidators: true },
  );
  console.log(`Seeded ${doc.role} (${doc.experienceLevel}) -> ${doc._id}`);
}
console.log("Profiles in DB:", await InterviewProfile.countDocuments());
await mongoose.disconnect();

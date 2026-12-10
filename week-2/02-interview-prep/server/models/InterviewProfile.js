import mongoose from "mongoose";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: LEVELS },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0 && v.length <= 15 && v.every((t) => t.trim().length > 0),
        message: "topics must contain 1-15 non-empty strings",
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model("InterviewProfile", schema);

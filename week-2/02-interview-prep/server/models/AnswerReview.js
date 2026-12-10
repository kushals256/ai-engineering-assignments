import mongoose from "mongoose";
import { RUBRIC_TYPES } from "../prompts/rubrics.js";

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    rubricType: { type: String, enum: RUBRIC_TYPES, default: "conceptual" },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, required: true, maxlength: 5000 },
    feedback: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("AnswerReview", schema);

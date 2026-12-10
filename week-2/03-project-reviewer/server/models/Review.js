import mongoose from "mongoose";

// draftFeedback is what the model wrote and is never changed after creation.
// finalFeedback is the instructor's text, only set by the approve action.
const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true },
    finalFeedback: { type: String, maxlength: 10000 },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model("Review", schema);

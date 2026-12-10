import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    // A reference by value. MongoDB does not enforce this like a SQL foreign key.
    conversationId: { type: String, ref: "Conversation", required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 20000 },
  },
  { timestamps: true, versionKey: false },
);

// Supports "all messages of one conversation in order" with _id as tie-breaker.
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.model("Message", messageSchema);

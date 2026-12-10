import mongoose from "mongoose";

// _id is the client-chosen conversation ID string (e.g. a UUID), so it
// matches Message.conversationId without conversion.
const conversationSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true, match: /^[A-Za-z0-9_-]{1,100}$/ },
    title: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false },
);

conversationSchema.index({ updatedAt: -1 });

export default mongoose.model("Conversation", conversationSchema);

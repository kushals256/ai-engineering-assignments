import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

// Reads only this conversation's messages, oldest first, and maps them to the
// { role, content } shape LangChain expects.
export async function getHistory(conversationId) {
  const docs = await Message.find({ conversationId })
    .sort({ createdAt: 1, _id: 1 })
    .select({ role: 1, content: 1, _id: 0 })
    .lean();
  return docs.map(({ role, content }) => ({ role, content }));
}

// Called only after a successful model response.
// 1. Upsert the metadata: $setOnInsert keeps the original title; the update
//    still bumps updatedAt so the list shows latest activity first.
// 2. Insert both messages in order (ordered insert -> increasing ObjectIds).
// This is two writes, not a transaction: if step 2 fails after step 1, the
// conversation exists with fewer messages, and the request returns 500.
export async function saveTurn(conversationId, userContent, assistantContent) {
  await Conversation.updateOne(
    { _id: conversationId },
    { $setOnInsert: { title: userContent.slice(0, 100) } },
    { upsert: true, timestamps: true },
  );
  const now = new Date();
  await Message.insertMany(
    [
      { conversationId, role: "user", content: userContent, createdAt: now, updatedAt: now },
      { conversationId, role: "assistant", content: assistantContent, createdAt: now, updatedAt: now },
    ],
    { ordered: true },
  );
}

export async function listConversations() {
  const docs = await Conversation.find().sort({ updatedAt: -1, _id: 1 }).select({ title: 1, updatedAt: 1 }).lean();
  return docs.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt.toISOString() }));
}

export async function conversationExists(conversationId) {
  return Boolean(await Conversation.exists({ _id: conversationId }));
}

export async function deleteConversation(conversationId) {
  await Message.deleteMany({ conversationId });
  await Conversation.deleteOne({ _id: conversationId });
}

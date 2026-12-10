import mongoose from "mongoose";

// Fail fast instead of buffering queries for 10 s when the DB is down, so the
// API can return a controlled 500.
mongoose.set("bufferCommands", false);

export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error("Set MONGO_URI in .env");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB connected:", mongoose.connection.name);
}

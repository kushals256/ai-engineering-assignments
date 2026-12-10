import mongoose from "mongoose";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const OBJECT_ID = /^[a-f\d]{24}$/i;

// Throws 400 for anything that is not a 24-char hex ObjectId.
export function requireObjectId(value, label = "id") {
  if (typeof value !== "string" || !OBJECT_ID.test(value)) {
    throw new HttpError(400, `${label} must be a valid ObjectId`);
  }
  return value;
}

export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

// Central error handler. Anything unexpected (including Mongo/network errors) becomes 500.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body too large" });
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: err.message });
  }
  console.error("Unhandled error:", err.name, err.message);
  res.status(500).json({ error: "Database or server error" });
}

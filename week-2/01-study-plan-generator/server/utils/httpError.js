export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Mongoose accepts any 12-char string as an ObjectId; we only accept 24 hex chars.
export function isObjectIdString(value) {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

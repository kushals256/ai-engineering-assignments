import { HttpError } from "../middleware/errors.js";

export function requireText(value, label, max) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${label} is required`);
  const text = value.trim();
  if (text.length > max) throw new HttpError(400, `${label} must be at most ${max} characters`);
  return text;
}

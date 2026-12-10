import { isNonEmptyString } from "../shared/http.js";
import { ALLOWED_TONES } from "./policies.js";

export function validateSupportRequest(body) {
  const { customerName, complaint, tone } = body ?? {};
  const errors = [];
  if (!isNonEmptyString(customerName, 100)) errors.push("customerName must be a non-empty string (max 100 characters)");
  if (!isNonEmptyString(complaint, 2000)) errors.push("complaint must be a non-empty string (max 2000 characters)");
  const normalizedTone = typeof tone === "string" ? tone.trim().toLowerCase() : "";
  if (!ALLOWED_TONES.includes(normalizedTone)) errors.push(`tone must be one of: ${ALLOWED_TONES.join(", ")}`);
  if (errors.length) return { errors };
  return { value: { customerName: customerName.trim(), complaint: complaint.trim(), tone: normalizedTone } };
}

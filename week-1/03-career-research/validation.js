import { isNonEmptyString } from "../shared/http.js";

export function validateCareerRequest(body) {
  const { targetRole, currentSkills, experienceLevel, location, weeksAvailable } = body ?? {};
  const errors = [];
  if (!isNonEmptyString(targetRole, 100)) errors.push("targetRole must be a non-empty string (max 100 characters)");
  if (!isNonEmptyString(experienceLevel, 50)) errors.push("experienceLevel must be a non-empty string (max 50 characters)");
  if (!isNonEmptyString(location, 100)) errors.push("location must be a non-empty string (max 100 characters)");
  // An empty array is allowed and means the student is a beginner.
  if (!Array.isArray(currentSkills) || currentSkills.length > 50 || !currentSkills.every((s) => isNonEmptyString(s, 60))) {
    errors.push("currentSkills must be an array (max 50) of non-empty strings");
  }
  // Bonus: optional weeksAvailable, 1-12 whole weeks. Defaults to 4.
  if (weeksAvailable !== undefined && !(Number.isInteger(weeksAvailable) && weeksAvailable >= 1 && weeksAvailable <= 12)) {
    errors.push("weeksAvailable, when provided, must be an integer from 1 to 12");
  }
  if (errors.length) return { errors };
  return {
    value: {
      targetRole: targetRole.trim(),
      experienceLevel: experienceLevel.trim(),
      location: location.trim(),
      currentSkills: [...new Set(currentSkills.map((s) => s.trim()))],
      weeksAvailable: weeksAvailable ?? 4,
    },
  };
}

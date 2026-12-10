import { isNonEmptyString } from "../shared/http.js";

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"];

export function validateEvaluationRequest(body) {
  const { topic, difficulty, question, candidateAnswer, referenceAnswer } = body ?? {};
  const errors = [];
  if (!isNonEmptyString(topic, 100)) errors.push("topic must be a non-empty string (max 100 characters)");
  const level = typeof difficulty === "string" ? difficulty.trim().toLowerCase() : "";
  if (!DIFFICULTIES.includes(level)) errors.push(`difficulty must be one of: ${DIFFICULTIES.join(", ")}`);
  if (!isNonEmptyString(question, 1000)) errors.push("question must be a non-empty string (max 1000 characters)");
  // Whitespace-only answers are rejected: there is nothing to evaluate.
  if (!isNonEmptyString(candidateAnswer, 5000)) errors.push("candidateAnswer must be a non-empty string (max 5000 characters)");
  if (referenceAnswer !== undefined && !isNonEmptyString(referenceAnswer, 5000)) {
    errors.push("referenceAnswer, when provided, must be a non-empty string (max 5000 characters)");
  }
  if (errors.length) return { errors };
  return {
    value: {
      topic: topic.trim(),
      difficulty: level,
      question: question.trim(),
      candidateAnswer: candidateAnswer.trim(),
      referenceAnswer: referenceAnswer?.trim(),
    },
  };
}

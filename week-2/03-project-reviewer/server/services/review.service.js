import { generateText } from "./llm.service.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewerPrompt } from "../prompts/reviewer.prompt.js";

export function generateDraftReview(llm, rubric, submission) {
  return generateText(llm, REVIEWER_SYSTEM_PROMPT, buildReviewerPrompt(rubric, submission));
}

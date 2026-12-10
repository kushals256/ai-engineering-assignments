import {
  STUDY_PLANNER_SYSTEM_PROMPT,
  buildStudyPlannerPrompt,
} from "../prompts/GoalPrompt.js";
import { extractText } from "./llm.service.js";

// Calls the model once and returns trimmed plain text ("" when empty).
// The caller decides how to treat empty output (502) and never persists here.
export async function generateStudyPlan(llm, goal, schedule) {
  const messages = [
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: buildStudyPlannerPrompt(goal, schedule) },
  ];
  const result = await llm.invoke(messages);
  return extractText(result);
}

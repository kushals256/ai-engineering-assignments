import { generateText } from "./llm.service.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildInterviewerPrompt } from "../prompts/interviewer.prompt.js";
import { buildEvaluatorSystemPrompt, buildEvaluatorPrompt } from "../prompts/evaluator.prompt.js";

export function generateQuestions(llm, profile, questionCount) {
  return generateText(llm, INTERVIEWER_SYSTEM_PROMPT, buildInterviewerPrompt(profile, questionCount));
}

export function evaluateAnswer(llm, profile, { question, answer, rubricType }) {
  return generateText(llm, buildEvaluatorSystemPrompt(rubricType), buildEvaluatorPrompt(profile, question, answer));
}

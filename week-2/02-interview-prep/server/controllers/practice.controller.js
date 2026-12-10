import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import { RUBRIC_TYPES } from "../prompts/rubrics.js";
import { HttpError } from "../middleware/errors.js";
import { generateQuestions, evaluateAnswer } from "../services/interview.service.js";
import { loadProfile } from "./profiles.controller.js";
import { requireText } from "./validation.js";

// Order matters: validate input -> load the saved profile -> call the model -> save.
export async function generatePractice(req, res) {
  const { profileId, questionCount } = req.body ?? {};
  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
    throw new HttpError(400, "questionCount must be an integer from 1 to 10");
  }
  const profile = await loadProfile(profileId);
  const questionsText = await generateQuestions(req.app.locals.llm, profile, questionCount);
  const set = await PracticeSet.create({ profileId: profile._id, questionCount, questionsText });
  res.status(201).json(set);
}

export async function reviewAnswer(req, res) {
  const body = req.body ?? {};
  const question = requireText(body.question, "question", 1000);
  const answer = requireText(body.answer, "answer", 5000);
  const rubricType = body.rubricType ?? "conceptual";
  if (!RUBRIC_TYPES.includes(rubricType)) {
    throw new HttpError(400, `rubricType must be one of ${RUBRIC_TYPES.join(", ")}`);
  }
  const profile = await loadProfile(body.profileId);
  const feedback = await evaluateAnswer(req.app.locals.llm, profile, { question, answer, rubricType });
  const review = await AnswerReview.create({ profileId: profile._id, rubricType, question, answer, feedback });
  res.status(201).json(review);
}

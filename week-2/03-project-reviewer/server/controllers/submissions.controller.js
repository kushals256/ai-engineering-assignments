import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { HttpError, requireObjectId } from "../middleware/errors.js";
import { requireText } from "./validation.js";
import { generateDraftReview } from "../services/review.service.js";

async function loadSubmission(id) {
  requireObjectId(id, "submission id");
  const submission = await Submission.findById(id).lean();
  if (!submission) throw new HttpError(404, "Submission not found");
  return submission;
}

export async function createSubmission(req, res) {
  const body = req.body ?? {};
  const projectName = requireText(body.projectName, "projectName", 120);
  const summary = requireText(body.summary, "summary", 5000);
  let codeExcerpt = "";
  if (body.codeExcerpt !== undefined && body.codeExcerpt !== null) {
    if (typeof body.codeExcerpt !== "string") throw new HttpError(400, "codeExcerpt must be a string");
    if (body.codeExcerpt.length > 10000) throw new HttpError(400, "codeExcerpt must be at most 10000 characters");
    codeExcerpt = body.codeExcerpt;
  }
  requireObjectId(body.rubricId, "rubricId");
  if (!(await Rubric.exists({ _id: body.rubricId }))) throw new HttpError(404, "Rubric not found");
  // status is always "pending" on create; only approval moves it to "reviewed".
  const submission = await Submission.create({ rubricId: body.rubricId, projectName, summary, codeExcerpt });
  res.status(201).json(submission);
}

export async function listSubmissions(req, res) {
  res.json(await Submission.find().sort({ createdAt: -1 }).populate("rubricId", "title").lean());
}

// Fetch submission + rubric from the DB, call the model, then save a new draft.
// Existing reviews (including approved ones) are never modified here.
export async function createReview(req, res) {
  const submission = await loadSubmission(req.params.id);
  const rubric = await Rubric.findById(submission.rubricId).lean();
  if (!rubric) throw new HttpError(404, "Rubric for this submission not found");
  const draftFeedback = await generateDraftReview(req.app.locals.llm, rubric, submission);
  const review = await Review.create({ submissionId: submission._id, draftFeedback, status: "draft" });
  res.status(201).json(review);
}

export async function listReviews(req, res) {
  const submission = await loadSubmission(req.params.id);
  res.json(await Review.find({ submissionId: submission._id }).sort({ createdAt: -1 }).lean());
}

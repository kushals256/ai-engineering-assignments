import InterviewProfile, { LEVELS } from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import PracticeSet from "../models/PracticeSet.js";
import { HttpError, requireObjectId } from "../middleware/errors.js";
import { requireText } from "./validation.js";

export function validateProfile(body = {}) {
  const role = requireText(body.role, "role", 100);
  if (!LEVELS.includes(body.experienceLevel)) {
    throw new HttpError(400, `experienceLevel must be one of ${LEVELS.join(", ")}`);
  }
  const rawTopics = typeof body.topics === "string" ? body.topics.split(",") : body.topics;
  if (!Array.isArray(rawTopics)) throw new HttpError(400, "topics must be a non-empty array");
  const topics = rawTopics.filter((t) => typeof t === "string").map((t) => t.trim()).filter(Boolean);
  if (topics.length === 0 || topics.length !== rawTopics.length) {
    throw new HttpError(400, "topics must be a non-empty array of non-empty strings");
  }
  if (topics.length > 15 || topics.some((t) => t.length > 60)) {
    throw new HttpError(400, "topics: at most 15 topics of up to 60 characters each");
  }
  return { role, experienceLevel: body.experienceLevel, topics };
}

// Shared helper: 400 for a malformed id, 404 when the profile does not exist.
export async function loadProfile(id, label = "profileId") {
  requireObjectId(id, label);
  const profile = await InterviewProfile.findById(id).lean();
  if (!profile) throw new HttpError(404, "Interview profile not found");
  return profile;
}

export async function createProfile(req, res) {
  const profile = await InterviewProfile.create(validateProfile(req.body));
  res.status(201).json(profile);
}

export async function listProfiles(req, res) {
  res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean());
}

export async function listProfileReviews(req, res) {
  const profile = await loadProfile(req.params.id, "id");
  res.json(await AnswerReview.find({ profileId: profile._id }).sort({ createdAt: -1 }).lean());
}

export async function listProfilePracticeSets(req, res) {
  const profile = await loadProfile(req.params.id, "id");
  res.json(await PracticeSet.find({ profileId: profile._id }).sort({ createdAt: -1 }).lean());
}

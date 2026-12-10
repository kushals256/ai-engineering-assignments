import { randomUUID } from "node:crypto";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan, { MAX_PLAN_CHARS } from "../models/StudyPlan.js";
import { generateStudyPlan } from "../services/planner.service.js";
import { availableHours, checkPlanWindow, toIsoDate } from "../utils/dates.js";
import { HttpError, isObjectIdString } from "../utils/httpError.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sendError(res, err, fallbackLog) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(fallbackLog, err.name);
  return res.status(500).json({ error: "Database error" });
}

// Shared by preview and confirm: validates the id, loads the goal from MongoDB
// (never trusting client hours/deadline) and checks the date window in JS.
async function loadGoal(goalId) {
  if (!isObjectIdString(goalId)) throw new HttpError(400, "A valid goalId is required");
  const goal = await StudyGoal.findById(goalId); // DB failure -> 500 via sendError
  if (!goal) throw new HttpError(404, "Study goal not found");
  return goal;
}

function planWindow(goal, now) {
  const window = checkPlanWindow(goal.deadline, now);
  if (!window.ok) throw new HttpError(400, window.error);
  return window.days;
}

// POST /api/plans/preview  { goalId }
// Calls the model and returns the draft. Never writes to MongoDB.
export async function previewPlan(req, res) {
  const { llm, now } = req.app.locals;
  let goal, days;
  try {
    goal = await loadGoal(req.body?.goalId);
    days = planWindow(goal, now());
  } catch (err) {
    return sendError(res, err, "Preview lookup failed:");
  }

  const totalHours = availableHours(days, goal.hoursPerDay);
  let generatedPlan;
  try {
    generatedPlan = await generateStudyPlan(llm, goal, {
      days,
      totalHours,
      startDate: toIsoDate(now()),
      deadline: toIsoDate(goal.deadline),
    });
  } catch (err) {
    console.error("Planner model call failed:", err.message);
    return res.status(502).json({ error: "AI service failed to generate a plan" });
  }
  if (!generatedPlan) {
    return res.status(502).json({ error: "AI service returned an empty plan" });
  }
  if (generatedPlan.length > MAX_PLAN_CHARS) {
    return res.status(502).json({ error: "AI plan exceeded the 50,000 character limit" });
  }

  return res.json({
    goalId: goal._id.toString(),
    days,
    availableHours: totalHours,
    goalVersion: goal.updatedAt.toISOString(),
    previewId: randomUUID(),
    generatedPlan,
  });
}

// POST /api/plans/confirm  { goalId, goalVersion, generatedPlan, previewId? }
// Saves the student-approved draft. Does not call the model.
export async function confirmPlan(req, res) {
  const { now } = req.app.locals;
  const { goalId, goalVersion, generatedPlan, previewId } = req.body ?? {};
  try {
    if (!isObjectIdString(goalId)) throw new HttpError(400, "A valid goalId is required");
    if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
      throw new HttpError(400, "goalVersion from the preview is required");
    }
    if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
      throw new HttpError(400, "generatedPlan must be non-empty text");
    }
    if (generatedPlan.length > MAX_PLAN_CHARS) {
      throw new HttpError(400, `generatedPlan must be at most ${MAX_PLAN_CHARS} characters`);
    }
    if (previewId !== undefined && (typeof previewId !== "string" || !UUID_RE.test(previewId))) {
      throw new HttpError(400, "previewId must be the UUID returned by preview");
    }

    const goal = await loadGoal(goalId);
    if (goal.updatedAt.toISOString() !== goalVersion) {
      throw new HttpError(409, "The goal changed after this preview. Generate a new preview.");
    }
    planWindow(goal, now()); // deadline may have passed since the preview

    const plan = await StudyPlan.create({
      goalId: goal._id,
      title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
      generatedPlan: generatedPlan.trim(),
      source: "ai",
      previewId,
      tasks: [],
    });
    return res.status(201).json(plan);
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.previewId) {
      return res.status(409).json({ error: "This preview has already been saved" });
    }
    return sendError(res, err, "Confirm failed:");
  }
}

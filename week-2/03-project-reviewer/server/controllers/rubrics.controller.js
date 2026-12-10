import Rubric from "../models/Rubric.js";
import { HttpError } from "../middleware/errors.js";
import { requireText } from "./validation.js";

export function validateRubric(body = {}) {
  const title = requireText(body.title, "title", 120);
  const assignmentInstructions = requireText(body.assignmentInstructions, "assignmentInstructions", 3000);
  if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
    throw new HttpError(400, "criteria must be a non-empty array of { name, description }");
  }
  if (body.criteria.length > 12) throw new HttpError(400, "criteria can have at most 12 items");
  const criteria = body.criteria.map((c, i) => ({
    name: requireText(c?.name, `criteria[${i}].name`, 80),
    description: requireText(c?.description, `criteria[${i}].description`, 500),
  }));
  return { title, assignmentInstructions, criteria };
}

export async function createRubric(req, res) {
  res.status(201).json(await Rubric.create(validateRubric(req.body)));
}

export async function listRubrics(req, res) {
  res.json(await Rubric.find().sort({ createdAt: -1 }).lean());
}

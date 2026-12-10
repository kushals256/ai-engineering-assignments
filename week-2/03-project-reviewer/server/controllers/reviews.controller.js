import Review from "../models/Review.js";
import Submission from "../models/Submission.js";
import { HttpError, requireObjectId } from "../middleware/errors.js";
import { requireText } from "./validation.js";

// Explicit instructor action. The model never calls this.
export async function approveReview(req, res) {
  requireObjectId(req.params.id, "review id");
  const finalFeedback = requireText(req.body?.finalFeedback, "finalFeedback", 10000);

  // Atomic: only a review that is still a draft can become approved, so two
  // concurrent approvals cannot both succeed.
  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, status: "draft" },
    { $set: { status: "approved", finalFeedback, approvedAt: new Date() } },
    { new: true, runValidators: true },
  );
  if (!review) {
    if (await Review.exists({ _id: req.params.id })) throw new HttpError(409, "Review is already approved");
    throw new HttpError(404, "Review not found");
  }
  await Submission.updateOne({ _id: review.submissionId }, { $set: { status: "reviewed" } });
  res.json(review);
}

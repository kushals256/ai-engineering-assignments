import { Router } from "express";
import { createSubmission, listSubmissions, createReview, listReviews } from "../controllers/submissions.controller.js";

const router = Router();
router.route("/").get(listSubmissions).post(createSubmission);
router.route("/:id/reviews").get(listReviews).post(createReview);
export default router;

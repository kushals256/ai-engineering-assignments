import { Router } from "express";
import { createProfile, listProfiles, listProfileReviews, listProfilePracticeSets } from "../controllers/profiles.controller.js";

const router = Router();
router.route("/").get(listProfiles).post(createProfile);
router.get("/:id/reviews", listProfileReviews);
router.get("/:id/practice-sets", listProfilePracticeSets);
export default router;

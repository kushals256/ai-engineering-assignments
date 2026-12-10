import { Router } from "express";
import { generatePractice, reviewAnswer } from "../controllers/practice.controller.js";

const router = Router();
router.post("/generate", generatePractice);
router.post("/review", reviewAnswer);
export default router;

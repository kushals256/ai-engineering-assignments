import { Router } from "express";
import { createRubric, listRubrics } from "../controllers/rubrics.controller.js";

const router = Router();
router.route("/").get(listRubrics).post(createRubric);
export default router;

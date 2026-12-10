import {Router} from "express";
import {listPlans,getPlan,createPlan,updatePlan,deletePlan} from "../controllers/plans.js";
import {previewPlan,confirmPlan} from "../controllers/aiPlans.js";
const router=Router();
// The old POST /generate (generate + save in one step) was replaced by preview/confirm.
router.post("/preview",previewPlan);
router.post("/confirm",confirmPlan);
router.route("/").get(listPlans).post(createPlan);
router.route("/:id").get(getPlan)
.patch(updatePlan)
.delete(deletePlan);
export default router;

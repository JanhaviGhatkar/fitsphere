import express from "express";
import { PERMISSIONS } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import * as c from "../../controllers/web/admin/plans.controller.js";

// Mounted at /admin/plans
const router = express.Router();
const manage = requireRole(PERMISSIONS.MANAGE_PLANS);

router.get("/", requireRole(PERMISSIONS.VIEW_PLANS), c.index);
router.get("/new", manage, c.newPlan);
router.post("/", manage, c.createPlan);
router.get("/:id/edit", manage, c.editPlan);
router.post("/:id/edit", manage, c.updatePlan);
router.post("/:id/status", manage, c.setPlanStatus);
router.get("/training-types/:id/edit", manage, c.editTrainingType);
router.post("/training-types/:id/edit", manage, c.updateTrainingType);

export default router;

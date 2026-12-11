import express from "express";
import { PERMISSIONS } from "../../../config/constants.js";
import { authMiddleware, roleMiddleware } from "../../../middleware/auth.middleware.js";
import { validate } from "../../../middleware/validation.middleware.js";
import {
  facilitySchema,
  planSchema,
  statusSchema,
  trainingTypeSchema,
} from "../../../validators/memberships/plan.validator.js";
import * as c from "../../../controllers/api/v1/memberships.controller.js";

// Mounted at /api/v1 -> /api/v1/plans..., /api/v1/training-types..., /api/v1/facilities...
const router = express.Router();
const view = [authMiddleware, roleMiddleware(PERMISSIONS.VIEW_PLANS)];
const manage = [authMiddleware, roleMiddleware(PERMISSIONS.MANAGE_PLANS)];

router.get("/plans", view, c.listPlans);
router.get("/plans/:id", view, c.showPlan);
router.get("/plans/:id/quote", view, c.quote);
router.post("/plans", manage, validate(planSchema), c.createPlan);
router.put("/plans/:id", manage, validate(planSchema), c.updatePlan);
router.patch("/plans/:id/status", manage, validate(statusSchema), c.setPlanStatus);

router.get("/training-types", view, c.listTrainingTypes);
router.put("/training-types/:id", manage, validate(trainingTypeSchema), c.updateTrainingType);

router.get("/facilities", view, c.listFacilities);
router.get("/facilities/:id", view, c.showFacility);
router.post("/facilities", manage, validate(facilitySchema), c.createFacility);
router.put("/facilities/:id", manage, validate(facilitySchema), c.updateFacility);
router.patch("/facilities/:id/status", manage, validate(statusSchema), c.setFacilityStatus);

export default router;

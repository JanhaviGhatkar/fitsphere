import express from "express";
import { PERMISSIONS } from "../../../config/constants.js";
import { authMiddleware, roleMiddleware } from "../../../middleware/auth.middleware.js";
import { validate } from "../../../middleware/validation.middleware.js";
import { createStaffSchema, updateStaffSchema } from "../../../validators/users/staff.validator.js";
import { statusSchema } from "../../../validators/memberships/plan.validator.js";
import * as c from "../../../controllers/api/v1/staff.controller.js";

const router = express.Router();

router.use(authMiddleware);

// Trainer list is needed by front-desk staff while onboarding members
router.get("/trainers", roleMiddleware(PERMISSIONS.MANAGE_MEMBERS), c.trainers);

// Everything else: Super Admin / Admin (role limits are checked again in the service)
router.use(roleMiddleware(PERMISSIONS.MANAGE_STAFF));
router.get("/roles", c.roles);
router.get("/", c.list);
router.post("/", validate(createStaffSchema), c.create);
router.get("/:id", c.show);
router.put("/:id", validate(updateStaffSchema), c.update);
router.patch("/:id/status", validate(statusSchema), c.setStatus);
router.post("/:id/reset-password", c.resetPassword);

export default router;

import express from "express";
import { PERMISSIONS } from "../../../config/constants.js";
import { authMiddleware, roleMiddleware } from "../../../middleware/auth.middleware.js";
import { validate } from "../../../middleware/validation.middleware.js";
import {
  assignTrainerSchema,
  onboardMemberSchema,
  renewMembershipSchema,
  updateMemberSchema,
} from "../../../validators/users/member.validator.js";
import { statusSchema } from "../../../validators/memberships/plan.validator.js";
import * as c from "../../../controllers/api/v1/members.controller.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware(PERMISSIONS.MANAGE_MEMBERS));

router.get("/", c.list);
router.post("/", validate(onboardMemberSchema), c.onboard);
router.get("/:id", c.show);
router.put("/:id", validate(updateMemberSchema), c.update);
router.patch("/:id/status", validate(statusSchema), c.setStatus);
router.post("/:id/renew", validate(renewMembershipSchema), c.renew);
router.patch("/:id/trainer", validate(assignTrainerSchema), c.assignTrainer);
router.post("/:id/reset-password", c.resetPassword);

export default router;

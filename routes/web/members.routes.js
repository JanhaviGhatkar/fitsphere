import express from "express";
import { PERMISSIONS } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import * as c from "../../controllers/web/admin/members.controller.js";

// Mounted at /admin/members
const router = express.Router();

router.use(requireRole(PERMISSIONS.MANAGE_MEMBERS));

router.get("/", c.index);
router.get("/new", c.newForm);
router.post("/", c.create);
router.get("/:id", c.show);
router.get("/:id/edit", c.editForm);
router.post("/:id/edit", c.update);
router.post("/:id/status", c.setStatus);
router.post("/:id/renew", c.renew);
router.post("/:id/trainer", c.assignTrainer);
router.post("/:id/reset-password", c.resetPassword);

export default router;

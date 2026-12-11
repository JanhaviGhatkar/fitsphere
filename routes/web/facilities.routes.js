import express from "express";
import { PERMISSIONS } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import * as c from "../../controllers/web/admin/facilities.controller.js";

// Mounted at /admin/facilities
const router = express.Router();
const manage = requireRole(PERMISSIONS.MANAGE_PLANS);

router.get("/", requireRole(PERMISSIONS.VIEW_PLANS), c.index);
router.get("/new", manage, c.newForm);
router.post("/", manage, c.create);
router.get("/:id/edit", manage, c.editForm);
router.post("/:id/edit", manage, c.update);
router.post("/:id/status", manage, c.setStatus);

export default router;

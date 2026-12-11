import express from "express";
import { ROLES } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import { adminDashboard } from "../../controllers/web/admin/dashboard.controller.js";
import membersRoutes from "./members.routes.js";
import staffRoutes from "./staff.routes.js";
import plansRoutes from "./membership.routes.js";
import facilitiesRoutes from "./facilities.routes.js";

// Mounted at /admin - management area. Each sub-router narrows the roles further.
const router = express.Router();

router.use(requireRole([ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]));

router.get("/dashboard", adminDashboard);
router.use("/members", membersRoutes);
router.use("/staff", staffRoutes);
router.use("/plans", plansRoutes);
router.use("/facilities", facilitiesRoutes);

export default router;

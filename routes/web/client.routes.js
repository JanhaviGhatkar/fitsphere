import express from "express";
import { ROLES } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import { clientDashboard } from "../../controllers/web/client/dashboard.controller.js";

const router = express.Router();

router.use(requireRole([ROLES.MEMBER]));

router.get("/dashboard", clientDashboard);

export default router;

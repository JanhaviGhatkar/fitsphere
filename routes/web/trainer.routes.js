import express from "express";
import { ROLES } from "../../config/constants.js";
import { requireRole } from "../../middleware/auth.middleware.js";
import { trainerDashboard } from "../../controllers/web/trainer/dashboard.controller.js";

const router = express.Router();

router.use(requireRole([ROLES.TRAINER]));

router.get("/dashboard", trainerDashboard);

export default router;

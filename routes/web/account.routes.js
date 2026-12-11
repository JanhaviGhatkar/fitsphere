import express from "express";
import { requireLogin } from "../../middleware/auth.middleware.js";
import {
  showChangePassword,
  submitChangePassword,
} from "../../controllers/web/account.controller.js";

const router = express.Router();

router.use(requireLogin);

router.get("/password", showChangePassword);
router.post("/password", submitChangePassword);

export default router;

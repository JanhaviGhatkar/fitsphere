import express from "express";
import { ENV } from "../../../config/constants.js";
import { validate } from "../../../middleware/validation.middleware.js";
import { rateLimit } from "../../../middleware/rateLimit.middleware.js";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { changePasswordSchema } from "../../../validators/auth/password.validator.js";
import {
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
} from "../../../validators/auth/login.validator.js";
import {
  changePassword,
  login,
  profile,
  sendOtp,
  verifyOtp,
} from "../../../controllers/api/v1/auth.controller.js";

const router = express.Router();

const loginLimit = rateLimit({
  windowMs: ENV.AUTH.LOGIN_RATE_WINDOW_MIN * 60 * 1000,
  max: ENV.AUTH.LOGIN_RATE_MAX,
  message: `Too many attempts. Try again in ${ENV.AUTH.LOGIN_RATE_WINDOW_MIN} minutes.`,
});

// Two ways to sign in
router.post("/login", loginLimit, validate(loginSchema), login);
router.post("/otp/send", loginLimit, validate(otpSendSchema), sendOtp);
router.post("/otp/verify", loginLimit, validate(otpVerifySchema), verifyOtp);

// Accounts are created through /api/v1/staff and /api/v1/members
router.post("/change-password", authMiddleware, validate(changePasswordSchema), changePassword);
router.get("/profile", authMiddleware, profile);

export default router;

import express from "express";
import { ENV, ROLE_HOME } from "../../config/constants.js";
import { redirectIfLoggedIn } from "../../middleware/auth.middleware.js";
import { rateLimit } from "../../middleware/rateLimit.middleware.js";
import {
  loginRateLimited,
  logout,
  passwordLogin,
  sendOtp,
  showLogin,
  verifyOtp,
} from "../../controllers/web/auth.controller.js";

const router = express.Router();

const loginLimit = rateLimit({
  windowMs: ENV.AUTH.LOGIN_RATE_WINDOW_MIN * 60 * 1000,
  max: ENV.AUTH.LOGIN_RATE_MAX,
  message: `Too many attempts. Please try again in ${ENV.AUTH.LOGIN_RATE_WINDOW_MIN} minutes.`,
  onLimit: loginRateLimited,
});

// Until the public landing page is built, "/" sends people to login or their dashboard
router.get("/", (req, res) =>
  res.redirect(req.user ? ROLE_HOME[req.user.role] || "/login" : "/login"),
);

router.get("/login", redirectIfLoggedIn, showLogin);
router.post("/login", loginLimit, passwordLogin);
router.post("/login/otp/send", loginLimit, sendOtp);
router.post("/login/otp/verify", loginLimit, verifyOtp);
router.post("/logout", logout);

export default router;

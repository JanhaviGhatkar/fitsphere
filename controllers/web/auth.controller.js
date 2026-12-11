/*
 * Website controller - /login, /logout
 * Renders pages and redirects. Never returns JSON.
 * Business logic lives in services/auth (shared with the API controller).
 */
import { ENV, LOGIN_METHOD } from "../../config/constants.js";
import { loginWithPassword } from "../../services/auth/auth.service.js";
import { requestLoginOtp, verifyLoginOtp } from "../../services/auth/otp.service.js";
import { validateBody } from "../../utils/helpers/validate.js";
import { clearAuthCookie, safeRedirect, setAuthCookie } from "../../utils/helpers/authCookie.js";
import {
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
} from "../../validators/auth/login.validator.js";

const OTP_STEP = { REQUEST: "request", VERIFY: "verify" };

// Everything the login page can show, with safe defaults
const renderLogin = (res, state = {}, status = 200) =>
  res.status(status).render("auth/login", {
    title: "Sign in",
    method: LOGIN_METHOD.PASSWORD,
    step: OTP_STEP.REQUEST,
    identifier: "",
    sentTo: null,
    resendInSec: 0,
    otpLength: ENV.OTP.LENGTH,
    next: "",
    error: null,
    success: null,
    ...state,
  });

// Known errors (AppError) show their message; anything else gets a generic one
const messageFor = (error) =>
  error.statusCode && error.statusCode < 500 ? error.message : "Something went wrong. Please try again.";

const finishLogin = (res, session, body) => {
  setAuthCookie(res, session.token, Boolean(body.remember));
  return res.redirect(safeRedirect(body.next, session.redirectTo));
};

// GET /login  (?method=otp opens the OTP tab)
export const showLogin = (req, res) => {
  renderLogin(res, {
    method: req.query.method === LOGIN_METHOD.OTP ? LOGIN_METHOD.OTP : LOGIN_METHOD.PASSWORD,
    next: typeof req.query.next === "string" ? req.query.next : "",
  });
};

// POST /login  - email/phone + password
export const passwordLogin = async (req, res) => {
  const { value, errors } = validateBody(loginSchema, req.body);
  const state = { method: LOGIN_METHOD.PASSWORD, identifier: req.body?.identifier || "", next: req.body?.next || "" };

  if (errors) return renderLogin(res, { ...state, error: errors[0].message }, 400);

  try {
    const session = await loginWithPassword(value);
    return finishLogin(res, session, value);
  } catch (error) {
    if (!error.statusCode) req.log.error(`Web login error: ${error.message}`, { stack: error.stack });
    return renderLogin(res, { ...state, error: messageFor(error) }, error.statusCode || 500);
  }
};

// POST /login/otp/send  - step 1 (also used by "Resend code")
export const sendOtp = async (req, res) => {
  const { value, errors } = validateBody(otpSendSchema, req.body);
  const isResend = req.body?.resend === "1";
  const state = {
    method: LOGIN_METHOD.OTP,
    step: isResend ? OTP_STEP.VERIFY : OTP_STEP.REQUEST,
    identifier: req.body?.identifier || "",
    next: req.body?.next || "",
  };

  if (errors) return renderLogin(res, { ...state, step: OTP_STEP.REQUEST, error: errors[0].message }, 400);

  try {
    const result = await requestLoginOtp({ identifier: value.identifier, ip: req.ip });
    return renderLogin(res, {
      ...state,
      step: OTP_STEP.VERIFY,
      identifier: value.identifier,
      sentTo: result.sentTo,
      resendInSec: result.resendInSec,
      // The subtitle already says where the code went; only confirm resends
      success: isResend ? `A new code has been sent to ${result.sentTo}.` : null,
    });
  } catch (error) {
    if (!error.statusCode) req.log.error(`OTP send error: ${error.message}`, { stack: error.stack });
    return renderLogin(res, { ...state, error: messageFor(error) }, error.statusCode || 500);
  }
};

// POST /login/otp/verify  - step 2
export const verifyOtp = async (req, res) => {
  const { value, errors } = validateBody(otpVerifySchema, req.body);
  const state = {
    method: LOGIN_METHOD.OTP,
    step: OTP_STEP.VERIFY,
    identifier: req.body?.identifier || "",
    sentTo: req.body?.sentTo || null,
    next: req.body?.next || "",
  };

  if (errors) return renderLogin(res, { ...state, error: errors[0].message }, 400);

  try {
    const session = await verifyLoginOtp(value);
    return finishLogin(res, session, value);
  } catch (error) {
    if (!error.statusCode) req.log.error(`OTP verify error: ${error.message}`, { stack: error.stack });
    return renderLogin(res, { ...state, error: messageFor(error) }, error.statusCode || 500);
  }
};

// Used by the rate limiter on the login routes
export const loginRateLimited = (req, res, message) =>
  renderLogin(
    res,
    {
      method: req.path.startsWith("/login/otp") ? LOGIN_METHOD.OTP : LOGIN_METHOD.PASSWORD,
      identifier: req.body?.identifier || "",
      error: message,
    },
    429,
  );

// POST /logout
export const logout = (req, res) => {
  if (req.user) req.log.info("Logout", { userId: req.user.id });
  clearAuthCookie(res);
  res.redirect("/login");
};

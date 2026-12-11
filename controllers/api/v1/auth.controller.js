/*
 * JSON API controller - /api/v1/auth/*
 * Thin layer: read validated input -> call service -> send JSON.
 * Clients send the token back as "Authorization: Bearer <token>".
 */
import { createSession, findLoginUser, loginWithPassword } from "../../../services/auth/auth.service.js";
import { changePassword as changeOwnPassword } from "../../../services/users/account.service.js";
import { requestLoginOtp, verifyLoginOtp } from "../../../services/auth/otp.service.js";
import { successResponse } from "../../../utils/response/apiResponse.js";

// POST /api/v1/auth/login  { identifier, password }
export const login = async (req, res, next) => {
  try {
    const session = await loginWithPassword(req.body);
    return successResponse(res, "Login successful", session);
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/otp/send  { identifier }
export const sendOtp = async (req, res, next) => {
  try {
    const result = await requestLoginOtp({ identifier: req.body.identifier, ip: req.ip });
    return successResponse(res, `Code sent to ${result.sentTo}`, result);
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/otp/verify  { identifier, code }
export const verifyOtp = async (req, res, next) => {
  try {
    const session = await verifyLoginOtp(req.body);
    return successResponse(res, "Login successful", session);
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/auth/change-password  { currentPassword, newPassword, confirmPassword }
// Returns a fresh token (the old one may carry the "must change password" mark)
export const changePassword = async (req, res, next) => {
  try {
    await changeOwnPassword(req.user.id, req.body);
    const session = await createSession(await findLoginUser(req.user.email), "password-change");
    return successResponse(res, "Password changed", session);
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/auth/profile
export const profile = (req, res) => {
  const { iat, exp, ...user } = req.user;
  return successResponse(res, "Profile fetched", user);
};

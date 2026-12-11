import { verifyToken } from "../config/jwt.js";
import { AUTH_COOKIE, ROLE_HOME } from "../config/constants.js";
import { clearAuthCookie } from "../utils/helpers/authCookie.js";
import { AppError } from "../utils/response/apiResponse.js";

// Token from "Authorization: Bearer <token>" (API / mobile) or the httpOnly cookie (website)
const getToken = (req) => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  return req.cookies?.[AUTH_COOKIE] || null;
};

const decode = (req) => {
  const token = getToken(req);
  if (!token) return null;
  try {
    return verifyToken(token);
  } catch {
    return null;
  }
};

/* ---------------- API (JSON responses) ---------------- */

// API paths a user with a temporary password may still call
const API_ALLOWED_BEFORE_CHANGE = ["/api/v1/auth/change-password", "/api/v1/auth/profile"];

export const authMiddleware = (req, res, next) => {
  const user = decode(req);
  if (!user) {
    return next(new AppError("Authentication required or token expired", 401));
  }
  if (user.mcp && !API_ALLOWED_BEFORE_CHANGE.includes(req.originalUrl.split("?")[0])) {
    return next(new AppError("Password change required. Call POST /api/v1/auth/change-password first.", 403));
  }
  req.user = user;
  next();
};

export const roleMiddleware = (allowedRoles = []) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(new AppError("You do not have permission to do this", 403));
  }
  next();
};

/* ---------------- Website (redirects + rendered pages) ---------------- */

// Makes the logged-in user (if any) available to every view as currentUser
export const attachUser = (req, res, next) => {
  let user = decode(req);

  // A token whose role has no home page (old token, renamed role) would make
  // /login and the dashboards redirect to each other forever. Treat it as logged out.
  if (user && !ROLE_HOME[user.role]) {
    if (req.cookies?.[AUTH_COOKIE]) clearAuthCookie(res);
    user = null;
  }

  req.user = user || undefined;
  res.locals.currentUser = user || null;
  next();
};

// Website: a user still on a temporary password can only reach these pages
const WEB_ALLOWED_BEFORE_CHANGE = ["/account/password", "/logout"];

export const enforcePasswordChange = (req, res, next) => {
  if (!req.user?.mcp) return next();
  if (req.originalUrl.startsWith("/api") || WEB_ALLOWED_BEFORE_CHANGE.includes(req.path)) return next();
  return res.redirect("/account/password");
};

export const requireLogin = (req, res, next) => {
  if (!req.user) {
    clearAuthCookie(res);
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  next();
};

export const requireRole = (allowedRoles = []) => (req, res, next) => {
  if (!req.user) return requireLogin(req, res, next);
  if (!allowedRoles.includes(req.user.role)) {
    return res.redirect(ROLE_HOME[req.user.role] || "/login");
  }
  next();
};

export const redirectIfLoggedIn = (req, res, next) => {
  if (req.user?.mcp) return res.redirect("/account/password");
  if (req.user && ROLE_HOME[req.user.role]) return res.redirect(ROLE_HOME[req.user.role]);
  next();
};

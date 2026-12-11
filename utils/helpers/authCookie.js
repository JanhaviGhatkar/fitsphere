import { AUTH_COOKIE, ENV, IS_PRODUCTION } from "../../config/constants.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const baseOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: IS_PRODUCTION,
  path: "/",
};

// "Keep me signed in" -> persistent cookie; otherwise it ends with the browser session
export const setAuthCookie = (res, token, remember = false) => {
  res.cookie(AUTH_COOKIE, token, {
    ...baseOptions,
    ...(remember ? { maxAge: ENV.AUTH.REMEMBER_ME_DAYS * DAY_MS } : {}),
  });
};

export const clearAuthCookie = (res) => res.clearCookie(AUTH_COOKIE, baseOptions);

// Only allow redirects to our own pages (blocks https://evil.com and //evil.com)
export const safeRedirect = (next, fallback) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : fallback;

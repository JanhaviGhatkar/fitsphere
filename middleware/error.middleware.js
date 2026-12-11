import { IS_PRODUCTION } from "../config/constants.js";
import { logger } from "../utils/logger/logger.js";

const wantsHtml = (req) =>
  !req.originalUrl.startsWith("/api") && req.accepts(["html", "json"]) === "html";

export const notFound = (req, res) => {
  if (wantsHtml(req)) {
    return res.status(404).render("errors/404", { title: "Page not found" });
  }
  return res.status(404).json({ success: false, message: "Route not found", error: null });
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const log = req.log || logger;

  // Expected errors (wrong password, validation...) are already visible as a 4xx
  // request line. Unexpected ones get the full stack.
  if (statusCode >= 500) {
    log.error(`${req.method} ${req.originalUrl} failed: ${err.message}`, {
      stack: err.stack,
      userId: req.user?.id,
    });
  }

  const message =
    statusCode >= 500 && IS_PRODUCTION ? "Internal Server Error" : err.message;

  if (wantsHtml(req)) {
    return res.status(statusCode).render("errors/500", {
      title: "Something went wrong",
      statusCode,
      message,
      requestId: req.id,
      stack: IS_PRODUCTION ? null : err.stack,
    });
  }

  return res.status(statusCode).json({
    success: false,
    message,
    requestId: req.id,
    error: IS_PRODUCTION ? null : err.stack,
  });
};

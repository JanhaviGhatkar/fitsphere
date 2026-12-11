import { randomUUID } from "crypto";
import { logger, requestLogger } from "../utils/logger/logger.js";

// Paths that would only add noise to the logs
const SKIP = /^\/(css|js|images|img|fonts|favicon|api\/health)/;

/**
 * - Gives every request an id (reuses X-Request-Id from a proxy if present)
 * - Adds req.log, a logger that tags every line with that id
 * - Logs one line per request when it finishes:
 *     5xx -> error, 4xx -> warn, everything else -> http
 *   In production LOG_LEVEL=warn, so only failed requests are written.
 */
export const requestLog = (req, res, next) => {
  const incoming = req.get("x-request-id");
  req.id = incoming && incoming.length <= 64 ? incoming : randomUUID();
  res.set("X-Request-Id", req.id);
  req.log = requestLogger(req.id);

  if (SKIP.test(req.path)) return next();

  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const status = res.statusCode;
    const level = status >= 500 ? "error" : status >= 400 ? "warn" : "http";

    logger.log(level, `${req.method} ${req.originalUrl} ${status} ${ms.toFixed(0)}ms`, {
      requestId: req.id,
      ip: req.ip,
      userId: req.user?.id,
      role: req.user?.role,
    });
  });

  next();
};

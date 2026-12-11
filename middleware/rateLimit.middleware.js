import { logger } from "../utils/logger/logger.js";

// Small in-memory rate limiter (per IP + route). Good enough for a single
// server; swap the Map for Redis when running more than one instance.
const buckets = new Map();

/**
 * @param {object}   opts
 * @param {number}   opts.windowMs
 * @param {number}   opts.max
 * @param {string}   opts.message
 * @param {Function} [opts.onLimit] (req, res, message) => custom response (web pages).
 *                                  Default: 429 JSON.
 */
export const rateLimit = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests. Please try again later.",
  onLimit,
} = {}) => {
  return (req, res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const entry = buckets.get(key);

    if (!entry || now > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count <= max) return next();

    if (entry.count === max + 1) {
      logger.warn(`Rate limit hit on ${req.baseUrl}${req.path}`, { ip: req.ip, requestId: req.id });
    }
    res.set("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
    if (onLimit) return onLimit(req, res, message);
    return res.status(429).json({ success: false, message, error: null });
  };
};

// Clear expired buckets every 10 minutes so the Map doesn't grow forever
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of buckets) {
    if (now > entry.resetAt) buckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

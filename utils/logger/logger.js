import path from "path";
import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { ENV, SENSITIVE_KEYS } from "../../config/constants.js";

/*
 * Log levels (lowest number = most important):
 *   error 0 | warn 1 | info 2 | http 3 | debug 4
 *
 * Defaults per environment (override with LOG_LEVEL / LOG_CONSOLE / LOG_FILE):
 *   local       -> console, debug and above, no files
 *   development -> console + files, info and above
 *   production  -> files only, warn and above (JSON, rotated daily, gzipped)
 */

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const SENSITIVE = new Set(SENSITIVE_KEYS);
const MAX_DEPTH = 5;

// Replace values of sensitive keys with "***" anywhere in the log metadata
const redact = (value, depth = 0) => {
  if (value === null || typeof value !== "object" || depth > MAX_DEPTH) return value;
  if (value instanceof Error) return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    out[key] = SENSITIVE.has(key.toLowerCase()) ? "***" : redact(val, depth + 1);
  }
  return out;
};

const redactFormat = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (key === "level" || key === "message" || key === "timestamp") continue;
    info[key] = SENSITIVE.has(key.toLowerCase()) ? "***" : redact(info[key]);
  }
  return info;
});

// Human-readable line for the console: [time] level [reqId] message {meta}
const consoleLine = printf(({ level, message, timestamp: ts, requestId, stack, env, ...meta }) => {
  const id = requestId ? ` [${String(requestId).slice(0, 8)}]` : "";
  const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `[${ts}] ${level}${id}: ${message}${extra}${stack ? `\n${stack}` : ""}`;
});

const fileTransport = (name, level) =>
  new DailyRotateFile({
    dirname: path.join(ENV.LOG.DIR, name),
    filename: `${name}-%DATE%.log`,
    datePattern: "YYYY-MM-DD",
    level,
    zippedArchive: true,
    maxSize: "20m",
    maxFiles: `${ENV.LOG.RETENTION_DAYS}d`,
    format: combine(timestamp(), json()),
  });

const transports = [];

if (ENV.LOG.FILE) {
  transports.push(fileTransport("error", "error"));
  transports.push(fileTransport("app", ENV.LOG.LEVEL));
}

if (ENV.LOG.CONSOLE) {
  transports.push(
    new winston.transports.Console({
      format: combine(colorize(), timestamp({ format: "HH:mm:ss" }), consoleLine),
    }),
  );
}

// Never run silent: if both are off, still record errors to the console
if (!transports.length) {
  transports.push(new winston.transports.Console({ level: "error" }));
}

export const logger = winston.createLogger({
  level: ENV.LOG.LEVEL,
  defaultMeta: { env: ENV.APP_ENV },
  format: combine(errors({ stack: true }), redactFormat()),
  transports,
  exitOnError: false,
});

/**
 * Logger bound to one request, so every line carries its requestId.
 *   req.log.info("Member created", { memberId })
 */
export const requestLogger = (requestId, extra = {}) => logger.child({ requestId, ...extra });

import winston from "winston";
import { ENV } from "../../config/constants.js";

const { combine, timestamp, printf, colorize } = winston.format;

const logFormat = printf(({ level, message, timestamp }) => {
  return `[${timestamp}] ${level}: ${message}`;
});

export const logger = winston.createLogger({
  level: "info",

  format: combine(
    timestamp({
      format: "YYYY-MM-DD HH:mm:ss",
    }),
    logFormat,
  ),

  transports: [
    new winston.transports.File({
      filename: "logs/error/error.log",
      level: "error",
    }),

    new winston.transports.File({
      filename: "logs/system/system.log",
    }),
  ],
});

if (ENV.APP_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({
          format: "YYYY-MM-DD HH:mm:ss",
        }),
        logFormat,
      ),
    }),
  );
}

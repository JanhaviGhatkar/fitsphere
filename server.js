import app from "./app.js";
import { ENV, IS_PRODUCTION } from "./config/constants.js";
import { AppDataSource, connectDB } from "./config/db.js";
import { verifyMailConfig } from "./services/notifications/email.service.js";
import { logger } from "./utils/logger/logger.js";

// Anything that escapes a try/catch still gets logged instead of vanishing
process.on("unhandledRejection", (reason) => {
  logger.error(`Unhandled promise rejection: ${reason?.message || reason}`, {
    stack: reason?.stack,
  });
});
process.on("uncaughtException", (error) => {
  logger.error(`Uncaught exception: ${error.message}`, { stack: error.stack });
  // State may be corrupt - exit and let the process manager (pm2/systemd) restart us
  setTimeout(() => process.exit(1), 500).unref();
});

let server;

const shutdown = async (signal) => {
  logger.info(`${signal} received, shutting down`);
  server?.close();
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  setTimeout(() => process.exit(0), 300).unref();
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

const startServer = async () => {
  try {
    if (IS_PRODUCTION && (ENV.MAIL.DRIVER === "log" || ENV.SMS.DRIVER === "log")) {
      throw new Error("MAIL_DRIVER / SMS_DRIVER cannot be 'log' in production (it would print OTPs)");
    }

    await connectDB();
    await verifyMailConfig();

    server = app.listen(ENV.PORT, () => {
      // warn level so the startup line is also written in production
      logger.warn(`${ENV.APP_NAME} started on port ${ENV.PORT} (${ENV.APP_ENV}, log level ${ENV.LOG.LEVEL})`);
    });
  } catch (error) {
    logger.error(`Startup failed: ${error.message}`, { stack: error.stack });
    setTimeout(() => process.exit(1), 300).unref();
  }
};

startServer();

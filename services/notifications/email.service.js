import nodemailer from "nodemailer";
import { ENV } from "../../config/constants.js";
import { logger } from "../../utils/logger/logger.js";

/*
 * MAIL_DRIVER=smtp -> real email through MAIL_HOST
 * MAIL_DRIVER=log  -> prints the email to the console (local development, never production)
 */
let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: ENV.MAIL.MAIL_HOST,
      port: ENV.MAIL.MAIL_PORT,
      secure: ENV.MAIL.MAIL_SECURE,
      auth: ENV.MAIL.MAIL_USER
        ? { user: ENV.MAIL.MAIL_USER, pass: ENV.MAIL.MAIL_PASSWORD }
        : undefined,
    });
  }
  return transporter;
};

// Called once at startup so a wrong SMTP password shows up immediately
export const verifyMailConfig = async () => {
  if (ENV.MAIL.DRIVER !== "smtp") {
    logger.info(`Mail driver "${ENV.MAIL.DRIVER}": emails are printed to the console, not sent`);
    return;
  }
  try {
    await getTransporter().verify();
    logger.info("SMTP connection verified");
  } catch (error) {
    // Don't stop the server - password login still works without mail
    logger.error(`SMTP check failed, emails will not be delivered: ${error.message}`);
  }
};

/**
 * @param {{ to: string, subject: string, html: string, text: string }} mail
 */
export const sendMail = async ({ to, subject, html, text }) => {
  if (ENV.MAIL.DRIVER === "log") {
    logger.info(`[mail:log] To: ${to} | ${subject}\n${text}`);
    return { delivered: false, driver: "log" };
  }

  const info = await getTransporter().sendMail({
    from: ENV.MAIL.MAIL_FROM,
    to,
    subject,
    html,
    text,
  });
  logger.debug(`Mail sent to ${to}`, { messageId: info.messageId });
  return { delivered: true, driver: "smtp" };
};

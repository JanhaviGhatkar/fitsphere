import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { MoreThan } from "typeorm";
import {
  ENV,
  LOGIN_METHOD,
  OTP_CHANNEL,
  OTP_PURPOSE,
} from "../../config/constants.js";
import { AppDataSource } from "../../config/db.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { logger } from "../../utils/logger/logger.js";
import { createSession, findLoginUser } from "./auth.service.js";
import { sendMail } from "../notifications/email.service.js";
import { isSmsEnabled, sendSms } from "../notifications/sms.service.js";
import { otpEmail, otpSms } from "../notifications/templates/otp.template.js";

/*
 * OTP login flow
 *   1. requestLoginOtp(identifier)  -> code sent by SMS (phone + SMS enabled) or email
 *   2. verifyLoginOtp(identifier, code) -> JWT session, same as password login
 *
 * Rules (all configurable in .env):
 *   - 6 digits, valid OTP_EXPIRY_MIN minutes, single use
 *   - OTP_MAX_ATTEMPTS wrong tries, then the code is dead
 *   - OTP_RESEND_SECONDS between sends, OTP_MAX_PER_HOUR per account
 *   - only an HMAC of the code is stored
 */

const repo = () => AppDataSource.getRepository("Otp");

const hashCode = (code) =>
  createHmac("sha256", ENV.JWT.JWT_SECRET).update(String(code)).digest("hex");

const sameHash = (a, b) => {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
};

const generateCode = () => {
  const max = 10 ** ENV.OTP.LENGTH;
  return String(randomInt(0, max)).padStart(ENV.OTP.LENGTH, "0");
};

const maskEmail = (email) => {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}${"*".repeat(Math.max(local.length - 2, 2))}@${domain}`;
};
const maskPhone = (phone) => `******${phone.slice(-4)}`;

const secondsAgo = (date) => Math.floor((Date.now() - new Date(date).getTime()) / 1000);

/**
 * Sends a login OTP.
 * Returns where it went (masked) and when the user may ask again.
 * If no account matches, returns a generic answer so accounts can't be discovered.
 */
export const requestLoginOtp = async ({ identifier, ip }) => {
  const user = await findLoginUser(identifier);
  const genericReply = {
    sentTo: "your registered email or phone",
    channel: null,
    expiresInSec: ENV.OTP.EXPIRY_MIN * 60,
    resendInSec: ENV.OTP.RESEND_SECONDS,
  };

  if (!user) {
    logger.warn("OTP requested for unknown account", { identifier, ip });
    return genericReply;
  }

  const lastHour = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await repo().find({
    where: { user: { id: user.id }, purpose: OTP_PURPOSE.LOGIN, createdAt: MoreThan(lastHour) },
    order: { createdAt: "DESC" },
  });

  if (recent[0]) {
    const wait = ENV.OTP.RESEND_SECONDS - secondsAgo(recent[0].createdAt);
    if (wait > 0) {
      throw new AppError(`Please wait ${wait} seconds before requesting another code`, 429);
    }
  }
  if (recent.length >= ENV.OTP.MAX_PER_HOUR) {
    logger.warn("OTP hourly limit reached", { userId: user.id, ip });
    throw new AppError("Too many codes requested. Try again in an hour or use your password.", 429);
  }

  // Phone number entered + SMS configured -> SMS. Otherwise email.
  const usePhone = !String(identifier).includes("@") && isSmsEnabled();
  const channel = usePhone ? OTP_CHANNEL.SMS : OTP_CHANNEL.EMAIL;

  const code = generateCode();
  const minutes = ENV.OTP.EXPIRY_MIN;

  // Kill any earlier unused codes so only the newest one works
  await repo()
    .createQueryBuilder()
    .update()
    .set({ consumedAt: () => "NOW()" })
    .where("user_id = :userId AND purpose = :purpose AND consumed_at IS NULL", {
      userId: user.id,
      purpose: OTP_PURPOSE.LOGIN,
    })
    .execute();

  const saved = await repo().save({
    user: { id: user.id },
    purpose: OTP_PURPOSE.LOGIN,
    channel,
    codeHash: hashCode(code),
    expiresAt: new Date(Date.now() + minutes * 60 * 1000),
    requestIp: ip || null,
  });

  const profile = user.management || user.member;
  try {
    if (channel === OTP_CHANNEL.SMS) {
      await sendSms({ to: user.phone, text: otpSms({ code, minutes }), otp: code });
    } else {
      await sendMail({ to: user.email, ...otpEmail({ name: profile?.firstName, code, minutes }) });
    }
  } catch (error) {
    await repo().delete(saved.id); // don't let a failed send count against the resend timer
    logger.error(`OTP delivery failed (${channel}): ${error.message}`, { userId: user.id });
    throw new AppError("We couldn't send the code right now. Please sign in with your password.", 503);
  }

  logger.info(`Login OTP sent (${channel})`, { userId: user.id });

  return {
    sentTo: channel === OTP_CHANNEL.SMS ? maskPhone(user.phone) : maskEmail(user.email),
    channel,
    expiresInSec: minutes * 60,
    resendInSec: ENV.OTP.RESEND_SECONDS,
  };
};

/**
 * Verifies a login OTP and, if correct, logs the user in.
 */
export const verifyLoginOtp = async ({ identifier, code }) => {
  const invalid = new AppError("Invalid or expired code", 401);
  const user = await findLoginUser(identifier);
  if (!user) throw invalid;

  const otp = await repo()
    .createQueryBuilder("o")
    .addSelect("o.codeHash")
    .where("o.user_id = :userId", { userId: user.id })
    .andWhere("o.purpose = :purpose", { purpose: OTP_PURPOSE.LOGIN })
    .andWhere("o.consumedAt IS NULL")
    .andWhere("o.expiresAt > NOW()")
    .orderBy("o.createdAt", "DESC")
    .getOne();

  if (!otp) throw invalid;

  if (otp.attempts >= ENV.OTP.MAX_ATTEMPTS) {
    await repo().update(otp.id, { consumedAt: new Date() });
    throw new AppError("Too many wrong attempts. Request a new code.", 429);
  }

  if (!sameHash(hashCode(code), otp.codeHash)) {
    const attempts = otp.attempts + 1;
    const left = ENV.OTP.MAX_ATTEMPTS - attempts;
    await repo().update(otp.id, {
      attempts,
      ...(left <= 0 ? { consumedAt: new Date() } : {}),
    });
    logger.warn("Wrong OTP entered", { userId: user.id, attemptsLeft: left });
    throw new AppError(
      left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong attempts. Request a new code.",
      401,
    );
  }

  // Single use: mark consumed only if nobody else consumed it in the meantime
  const { affected } = await repo()
    .createQueryBuilder()
    .update()
    .set({ consumedAt: () => "NOW()" })
    .where("id = :id AND consumed_at IS NULL", { id: otp.id })
    .execute();
  if (!affected) throw invalid;

  return createSession(user, LOGIN_METHOD.OTP);
};

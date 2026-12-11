/*
 * Login accounts (fitsphere_users) - shared by staff and member services.
 * Profiles (managements / members) are handled in staff.service / member.service.
 */
import { AppDataSource } from "../../config/db.js";
import { comparePassword, hashPassword } from "../../config/jwt.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { logger } from "../../utils/logger/logger.js";
import { generateTempPassword } from "../../utils/generators/password.js";
import { normalizePhone } from "../auth/auth.service.js";
import { sendMail } from "../notifications/email.service.js";
import { welcomeEmail } from "../notifications/templates/welcome.template.js";

const users = (manager = AppDataSource.manager) => manager.getRepository("User");

/**
 * Throws a 409 naming the field if email or phone is already used by another account.
 */
export const assertContactAvailable = async (manager, { email, phone }, excludeUserId = null) => {
  const repo = users(manager);
  const check = async (field, value, label) => {
    if (!value) return;
    const qb = repo.createQueryBuilder("u").where(
      field === "email" ? "LOWER(u.email) = LOWER(:value)" : "u.phone = :value",
      { value },
    );
    if (excludeUserId) qb.andWhere("u.id <> :id", { id: excludeUserId });
    if (await qb.getExists()) {
      const err = new AppError(`This ${label} is already registered to another account`, 409);
      err.field = field;
      throw err;
    }
  };
  await check("email", email, "email address");
  await check("phone", phone, "mobile number");
};

/**
 * Creates the login row with a temporary password. Must run inside the caller's transaction.
 * @returns {{ user, tempPassword }}
 */
export const createAccount = async (manager, { email, phone, userType }) => {
  const normalized = { email: email.toLowerCase(), phone: normalizePhone(phone) };
  await assertContactAvailable(manager, normalized);

  const tempPassword = generateTempPassword();
  const user = await users(manager).save({
    ...normalized,
    password: await hashPassword(tempPassword),
    userType,
    mustChangePassword: true,
  });
  return { user, tempPassword };
};

// Keeps the login email/phone in step when a profile's contact details are edited
export const updateAccountContact = async (manager, userId, { email, phone }) => {
  const changes = {};
  if (email) changes.email = email.toLowerCase();
  if (phone) changes.phone = normalizePhone(phone);
  if (!Object.keys(changes).length) return changes;
  await assertContactAvailable(manager, changes, userId);
  await users(manager).update(userId, changes);
  return changes;
};

export const setAccountActive = async (manager, userId, isActive) => {
  await users(manager).update(userId, { isActive });
};

/**
 * Sends the welcome / reset email. Never throws: the account is already saved,
 * so a mail problem is reported back instead of undoing the onboarding.
 * @returns {{ sent: boolean }}
 */
export const sendWelcome = async ({ email, name, tempPassword, roleLabel, code, isReset = false }) => {
  try {
    await sendMail({ to: email, ...welcomeEmail({ name, email, tempPassword, roleLabel, code, isReset }) });
    return { sent: true };
  } catch (error) {
    logger.error(`Welcome email failed for ${email}: ${error.message}`);
    return { sent: false };
  }
};

/**
 * Admin "Reset password": new temporary password, emailed, must change on next login.
 */
export const resetToTempPassword = async (userId, { name, roleLabel }) => {
  const user = await users().findOneBy({ id: userId });
  if (!user) throw new AppError("Account not found", 404);

  const tempPassword = generateTempPassword();
  await users().update(userId, {
    password: await hashPassword(tempPassword),
    mustChangePassword: true,
  });

  const mail = await sendWelcome({ email: user.email, name, tempPassword, roleLabel, isReset: true });
  return { ...mail, tempPassword, email: user.email };
};

/**
 * User changes their own password.
 */
export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await users()
    .createQueryBuilder("u")
    .addSelect("u.password")
    .where("u.id = :id", { id: userId })
    .getOne();
  if (!user) throw new AppError("Account not found", 404);

  if (!(await comparePassword(currentPassword, user.password))) {
    const err = new AppError("Current password is incorrect", 400);
    err.field = "currentPassword";
    throw err;
  }
  if (await comparePassword(newPassword, user.password)) {
    const err = new AppError("New password must be different from the current one", 400);
    err.field = "newPassword";
    throw err;
  }

  await users().update(userId, {
    password: await hashPassword(newPassword),
    mustChangePassword: false,
    passwordChangedAt: new Date(),
  });
  logger.info("Password changed", { userId });
};

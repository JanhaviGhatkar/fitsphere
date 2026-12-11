import {
  ENV,
  LOGIN_METHOD,
  ROLE_HOME,
  ROLES,
  USER_TYPE,
  normalizeRole,
} from "../../config/constants.js";
import { AppDataSource } from "../../config/db.js";
import { comparePassword, generateToken } from "../../config/jwt.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { logger } from "../../utils/logger/logger.js";

const toPublicUser = (user, role, profile) => ({
  id: user.id,
  mustChangePassword: Boolean(user.mustChangePassword),
  email: user.email,
  phone: user.phone,
  userType: user.userType,
  role,
  code: profile?.employeeCode || profile?.memberCode || null,
  firstName: profile?.firstName || null,
  lastName: profile?.lastName || null,
});

/**
 * Loads an active user with profile + role, by email or phone.
 * Shared by password login and OTP login.
 */
export const findLoginUser = async (identifier, { withPassword = false } = {}) => {
  const value = String(identifier || "").trim();
  const qb = AppDataSource.getRepository("User")
    .createQueryBuilder("u")
    .leftJoinAndSelect("u.management", "management")
    .leftJoinAndSelect("management.role", "role")
    .leftJoinAndSelect("u.member", "member")
    .where("u.isActive = :active", { active: true })
    .andWhere("u.deletedAt IS NULL");

  if (withPassword) qb.addSelect("u.password");

  if (value.includes("@")) {
    qb.andWhere("LOWER(u.email) = LOWER(:value)", { value });
  } else {
    qb.andWhere("u.phone = :value", { value: normalizePhone(value) });
  }
  return qb.getOne();
};

// Stored phones are 10-digit Indian mobiles; accept +91 / 0 prefixes and spaces
export const normalizePhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
};

/**
 * Checks the account can log in, issues the JWT, records lastLoginAt.
 * Every login method ends here.
 */
export const createSession = async (user, method) => {
  const isStaff = user.userType === USER_TYPE.MANAGEMENT;
  const profile = isStaff ? user.management : user.member;

  if (!profile) {
    throw new AppError("Account profile is incomplete. Contact the gym admin.", 403);
  }
  if (profile.isActive === false) {
    throw new AppError("This account has been deactivated", 403);
  }
  if (isStaff && (!profile.role || !profile.role.isActive)) {
    throw new AppError("No active role is assigned to this account", 403);
  }

  const role = isStaff ? normalizeRole(profile.role.name) : ROLES.MEMBER;
  if (!ROLE_HOME[role]) {
    logger.warn("Login blocked: unknown role", { userId: user.id, role: profile.role.name });
    throw new AppError(
      `Your account's role "${profile.role.name}" is not set up in ${ENV.APP_NAME}. Contact the gym admin.`,
      403,
    );
  }
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ");

  const token = generateToken({
    id: user.id,
    profileId: profile.id,
    email: user.email,
    userType: user.userType,
    role,
    name,
    // Web pages send the user to /account/password until this is false
    mcp: user.mustChangePassword ? 1 : undefined,
  });

  await AppDataSource.getRepository("User").update({ id: user.id }, { lastLoginAt: new Date() });
  logger.info(`Login success (${method})`, { userId: user.id, role });

  return {
    token,
    mustChangePassword: Boolean(user.mustChangePassword),
    redirectTo: user.mustChangePassword ? "/account/password" : ROLE_HOME[role] || "/",
    user: toPublicUser(user, role, profile),
  };
};

export const loginWithPassword = async ({ identifier, password }) => {
  const user = await findLoginUser(identifier, { withPassword: true });

  // Same message for "no user" and "wrong password" so accounts can't be probed
  if (!user || !(await comparePassword(password, user.password))) {
    logger.warn("Login failed (password)", { identifier });
    throw new AppError("Invalid email/phone or password", 401);
  }

  return createSession(user, LOGIN_METHOD.PASSWORD);
};

import dotenv from "dotenv";

/*
 * The ONLY file that reads process.env.
 * Everything else imports ENV / constants from here.
 */
dotenv.config({
  path: `.env.${process.env.APP_ENV || "development"}`,
  quiet: true,
});

const env = process.env;
const APP_ENV = env.APP_ENV || "development";
const IS_PROD = APP_ENV === "production";

const toBool = (value, fallback = false) =>
  value === undefined || value === "" ? fallback : String(value).toLowerCase() === "true";
const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

export const ENV = {
  APP_ENV,
  PORT: toInt(env.PORT, 5000),
  APP_NAME: env.APP_NAME || "FitSphere",
  APP_URL: env.APP_URL || `http://localhost:${toInt(env.PORT, 5000)}`,

  DB: {
    HOST: env.DB_HOST,
    PORT: toInt(env.DB_PORT, 5432),
    USER: env.DB_USER,
    PASSWORD: env.DB_PASSWORD,
    NAME: env.DB_NAME,
    // Auto-create/alter tables from models. Never true in production - use migrations.
    SYNC: toBool(env.DB_SYNC, !IS_PROD),
    // Create the database itself on startup if it doesn't exist
    AUTO_CREATE: toBool(env.DB_AUTO_CREATE, !IS_PROD),
    // Log every SQL query (local debugging only)
    LOG_QUERIES: toBool(env.DB_LOG_QUERIES, false),
  },

  JWT: {
    JWT_SECRET: env.JWT_SECRET,
    JWT_EXPIRES_IN: env.JWT_EXPIRES_IN || "7d",
  },

  AUTH: {
    BCRYPT_SALT_ROUNDS: toInt(env.BCRYPT_SALT_ROUNDS, 12),
    REMEMBER_ME_DAYS: toInt(env.REMEMBER_ME_DAYS, 7),
    LOGIN_RATE_WINDOW_MIN: toInt(env.LOGIN_RATE_WINDOW_MIN, 15),
    LOGIN_RATE_MAX: toInt(env.LOGIN_RATE_MAX, 20),
  },

  OTP: {
    LENGTH: toInt(env.OTP_LENGTH, 6),
    EXPIRY_MIN: toInt(env.OTP_EXPIRY_MIN, 5),
    MAX_ATTEMPTS: toInt(env.OTP_MAX_ATTEMPTS, 5),
    RESEND_SECONDS: toInt(env.OTP_RESEND_SECONDS, 60),
    MAX_PER_HOUR: toInt(env.OTP_MAX_PER_HOUR, 5),
  },

  LOG: {
    // error | warn | info | http | debug
    LEVEL: env.LOG_LEVEL || (IS_PROD ? "warn" : APP_ENV === "local" ? "debug" : "info"),
    DIR: env.LOG_DIR || "logs",
    CONSOLE: toBool(env.LOG_CONSOLE, !IS_PROD),
    FILE: toBool(env.LOG_FILE, APP_ENV !== "local"),
    RETENTION_DAYS: toInt(env.LOG_RETENTION_DAYS, IS_PROD ? 30 : 7),
  },

  REDIS: {
    REDIS_HOST: env.REDIS_HOST,
    REDIS_PORT: env.REDIS_PORT,
  },

  SESSION_SECRET: env.SESSION_SECRET,

  MAIL: {
    // "smtp" sends real email. "log" prints the email to the console (local only).
    DRIVER: env.MAIL_DRIVER || (IS_PROD ? "smtp" : "log"),
    MAIL_HOST: env.MAIL_HOST,
    MAIL_PORT: toInt(env.MAIL_PORT, 587),
    MAIL_SECURE: toBool(env.MAIL_SECURE, false),
    MAIL_USER: env.MAIL_USER,
    MAIL_PASSWORD: env.MAIL_PASSWORD,
    MAIL_FROM: env.MAIL_FROM || `FitSphere <${env.MAIL_USER || "no-reply@fitsphere.in"}>`,
  },

  SMS: {
    // "none" = SMS off (OTP goes to email). "log" = print to console (local only).
    // Provider drivers (e.g. "msg91") are added in services/notifications/sms.service.js
    DRIVER: env.SMS_DRIVER || "none",
    API_KEY: env.SMS_API_KEY,
    SENDER_ID: env.SMS_SENDER_ID,
    OTP_TEMPLATE_ID: env.SMS_OTP_TEMPLATE_ID,
  },

  SEED: {
    ADMIN_EMAIL: env.SEED_ADMIN_EMAIL,
    ADMIN_PHONE: env.SEED_ADMIN_PHONE,
    ADMIN_PASSWORD: env.SEED_ADMIN_PASSWORD,
    ADMIN_FIRST_NAME: env.SEED_ADMIN_FIRST_NAME || "Super",
    ADMIN_LAST_NAME: env.SEED_ADMIN_LAST_NAME || "Admin",
  },
};

export const IS_PRODUCTION = IS_PROD;

export const DB_TABLES_PREFIX = "fitsphere_";

export const AUTH_COOKIE = "fs_token";

export const GENDER = {
  MALE: "male",
  FEMALE: "female",
  TRANSGENDER: "transgender",
  OTHER: "other",
};

export const USER_TYPE = {
  MANAGEMENT: "management",
  MEMBER: "member",
};

export const SALARY_TYPE = {
  MONTHLY: "monthly",
  DAILY: "daily",
  HOURLY: "hourly",
};

// Staff roles (rows in fitsphere_roles). Members get the virtual role MEMBER.
export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  TRAINER: "TRAINER",
  RECEPTIONIST: "RECEPTIONIST",
  MEMBER: "MEMBER",
};

export const STAFF_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.TRAINER,
  ROLES.RECEPTIONIST,
];

export const ADMIN_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

// "Super Admin", "super-admin", " admin " -> "SUPER_ADMIN", "ADMIN"
export const normalizeRole = (name = "") =>
  String(name).trim().toUpperCase().replace(/[\s-]+/g, "_");

// Prefixes for human-readable codes, e.g. EMP00001 / FSM00001
export const CODE_PREFIX = {
  EMPLOYEE: "EMP",
  MEMBER: "FSM",
};

// Where each role lands after logging in on the website.
export const ROLE_HOME = {
  SUPER_ADMIN: "/admin/dashboard",
  ADMIN: "/admin/dashboard",
  MANAGER: "/admin/dashboard",
  RECEPTIONIST: "/admin/dashboard",
  TRAINER: "/trainer/dashboard",
  MEMBER: "/client/dashboard",
};

/* ---------- Members ---------- */
export const ACTIVITY_LEVEL = {
  SEDENTARY: "sedentary",
  LIGHT: "light",
  MODERATE: "moderate",
  ACTIVE: "active",
  VERY_ACTIVE: "very_active",
};

export const FITNESS_LEVEL = {
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced",
};

export const FITNESS_GOALS = [
  "Weight loss",
  "Muscle gain",
  "General fitness",
  "Strength",
  "Endurance",
  "Flexibility & mobility",
  "Body recomposition",
  "Sports performance",
];

/* ---------- Memberships ---------- */
export const PLAN_TYPE = {
  MONTHLY: "monthly",
  QUARTERLY: "quarterly",
  HALF_YEARLY: "half_yearly",
  ANNUAL: "annual",
  CUSTOM: "custom",
};

// Default length of each plan type, in days (custom = admin enters it)
export const PLAN_TYPE_DAYS = {
  monthly: 30,
  quarterly: 90,
  half_yearly: 180,
  annual: 365,
};

export const ACCESS_LEVEL = {
  BASIC: "basic",
  STANDARD: "standard",
  PREMIUM: "premium",
};

/* ---------- Facilities (the gym / sports complex amenities) ---------- */
export const FACILITY_CATEGORY = {
  FITNESS: "fitness",       // gym floor, cardio zone, functional area
  WELLNESS: "wellness",     // sauna, steam bath, spa
  AQUATIC: "aquatic",       // swimming pool, jacuzzi
  SPORTS: "sports",         // badminton court, cricket turf, squash
  MIND_BODY: "mind_body",   // meditation room, yoga studio
  AMENITY: "amenity",       // locker room, parking, cafe
};

// included = part of the membership; hourly = booked and paid per hour
export const FACILITY_PRICING = {
  INCLUDED: "included",
  HOURLY: "hourly",
};

// Fixed codes so code can rely on them; names/prices are editable by admins
export const TRAINING_TYPE_CODE = {
  SELF: "SELF",
  GENERAL: "GENERAL",
  PERSONAL: "PERSONAL",
  GROUP: "GROUP",
};

export const SUBSCRIPTION_STATUS = {
  ACTIVE: "active",
  UPCOMING: "upcoming",
  EXPIRED: "expired",
  CANCELLED: "cancelled",
};

export const PAYMENT_STATUS = {
  PENDING: "pending",
  PAID: "paid",
};

// Days before expiry when a membership shows as "Expiring soon"
export const EXPIRY_WARNING_DAYS = 7;

/* ---------- Permissions ---------- */
export const PERMISSIONS = {
  // create / edit / deactivate staff accounts
  MANAGE_STAFF: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  // onboard / edit members, renew memberships
  MANAGE_MEMBERS: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
  // create / edit plans, prices and training types
  MANAGE_PLANS: [ROLES.SUPER_ADMIN, ROLES.ADMIN],
  // see plans (needed to onboard)
  VIEW_PLANS: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
};

export const PAGE_SIZE = 20;

export const LOGIN_METHOD = {
  PASSWORD: "password",
  OTP: "otp",
};

export const OTP_PURPOSE = {
  LOGIN: "login",
  RESET_PASSWORD: "reset_password",
};

export const OTP_CHANNEL = {
  EMAIL: "email",
  SMS: "sms",
};

// Field names whose values are always masked in logs
export const SENSITIVE_KEYS = [
  "password",
  "newpassword",
  "confirmpassword",
  "otp",
  "code",
  "token",
  "authorization",
  "cookie",
  "jwt",
  "secret",
  "apikey",
];

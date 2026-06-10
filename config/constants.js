import dotenv from "dotenv";

dotenv.config({
  path: `.env.${process.env.APP_ENV || "development"}`,
});

export const ENV = {
  APP_ENV: process.env.APP_ENV,
  PORT: process.env.PORT,
  APP_NAME: process.env.APP_NAME,
  DB: {
    HOST: process.env.DB_HOST,
    PORT: process.env.DB_PORT,
    USER: process.env.DB_USER,
    PASSWORD: process.env.DB_PASSWORD,
    NAME: process.env.DB_NAME,
  },
  JWT: {
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  },
  REDIS: {
    REDIS_HOST: process.env.REDIS_HOST,
    REDIS_PORT: process.env.REDIS_PORT,
  },
  SESSION_SECRET: process.env.SESSION_SECRET,
  MAIL: {
    MAIL_HOST: process.env.MAIL_HOST,
    MAIL_PORT: process.env.MAIL_PORT,
    MAIL_USER: process.env.MAIL_USER,
    MAIL_PASSWORD: process.env.MAIL_PASSWORD,
  },
};

export const DB_TABLES_PREFIX = "fitsphere_";
// constants/enums.js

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

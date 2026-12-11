import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { ENV } from "./constants.js";

if (!ENV.JWT.JWT_SECRET) {
  throw new Error(
    `JWT_SECRET is missing. Check .env.${ENV.APP_ENV} (run with the right APP_ENV).`,
  );
}

export const generateToken = (payload) => {
  return jwt.sign(payload, ENV.JWT.JWT_SECRET, {
    expiresIn: ENV.JWT.JWT_EXPIRES_IN,
  });
};

export const verifyToken = (token) => {
  return jwt.verify(token, ENV.JWT.JWT_SECRET);
};

export const hashPassword = async (password) => {
  return bcrypt.hash(password, ENV.AUTH.BCRYPT_SALT_ROUNDS);
};

export const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

import Joi from "joi";
import { ENV } from "../../config/constants.js";

// Email address or 10-digit mobile (+91 / 0 prefix and spaces allowed)
export const identifier = Joi.alternatives()
  .try(
    Joi.string().trim().lowercase().email(),
    Joi.string().trim().pattern(/^(\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/),
  )
  .required()
  .messages({
    "alternatives.match": "Enter a valid email address or 10-digit mobile number",
    "any.required": "Email or mobile number is required",
  });

export const loginSchema = Joi.object({
  identifier,
  password: Joi.string().max(128).required().messages({ "any.required": "Password is required" }),
  remember: Joi.any(), // checkbox on the web form
  next: Joi.string().allow(""), // web: page to return to
});

export const otpSendSchema = Joi.object({
  identifier,
  next: Joi.string().allow(""),
});

export const otpVerifySchema = Joi.object({
  identifier,
  code: Joi.string()
    .trim()
    .pattern(new RegExp(`^\\d{${ENV.OTP.LENGTH}}$`))
    .required()
    .messages({ "string.pattern.base": `Enter the ${ENV.OTP.LENGTH}-digit code`, "any.required": "Enter the code" }),
  remember: Joi.any(),
  next: Joi.string().allow(""),
});

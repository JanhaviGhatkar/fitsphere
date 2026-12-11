import Joi from "joi";
import { GENDER } from "../config/constants.js";

/*
 * Building blocks shared by the user / membership validators.
 * Web forms send everything as strings and empty fields as "",
 * so optional fields use .empty("") to treat "" as "not provided".
 */

const toDateString = (d) => d.toISOString().slice(0, 10);

// "YYYY-MM-DD" kept as a string (no timezone shifts on DATE columns)
export const isoDate = () =>
  Joi.string()
    .trim()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value, helpers) => {
      const d = new Date(`${value}T00:00:00Z`);
      return Number.isNaN(d.getTime()) || toDateString(d) !== value ? helpers.error("date.base") : value;
    })
    .messages({ "string.pattern.base": "{#label} must be a valid date", "date.base": "{#label} must be a valid date" });

export const pastDate = () =>
  isoDate().custom((value, helpers) =>
    value > new Date().toISOString().slice(0, 10) ? helpers.error("date.max") : value,
  ).messages({ "date.max": "{#label} can't be in the future" });

export const mobile = () =>
  Joi.string()
    .trim()
    .pattern(/^(\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/)
    .messages({ "string.pattern.base": "{#label} must be a valid 10-digit mobile number" });

export const email = () => Joi.string().trim().lowercase().email().max(255);

export const text = (max = 255) => Joi.string().trim().max(max).empty("").allow(null);

export const optionalNumber = (min, max) => {
  let n = Joi.number().empty("").allow(null);
  if (min !== undefined) n = n.min(min);
  if (max !== undefined) n = n.max(max);
  return n;
};

export const id = () => Joi.number().integer().positive();

// Checkbox / toggle: "1", "on", "true", true. Missing = false.
export const flag = () => Joi.boolean().truthy("1", "on", "yes").falsy("0", "off", "no", "").default(false);

// Same, but missing = "leave unchanged" (for updates). Web controllers send "0" for unticked boxes.
export const optionalFlag = () => Joi.boolean().truthy("1", "on", "yes").falsy("0", "off", "no", "");

// Fields every person (staff or member) has
export const personFields = {
  firstName: Joi.string().trim().max(100).required(),
  lastName: text(100),
  gender: Joi.string().valid(...Object.values(GENDER)).empty("").allow(null),
  dob: pastDate().empty("").allow(null),
  email: email().required(),
  phone: mobile().required(),
  addressLine1: text(255),
  addressLine2: text(255),
  city: text(100),
  state: text(100),
  country: text(100),
  pincode: Joi.string().trim().pattern(/^\d{6}$/).empty("").allow(null).messages({
    "string.pattern.base": "Pincode must be 6 digits",
  }),
};

export const listQuery = {
  q: Joi.string().trim().max(100).empty(""),
  status: Joi.string().trim().empty(""),
  page: Joi.number().integer().min(1).empty(""),
  limit: Joi.number().integer().min(1).max(100).empty(""),
};

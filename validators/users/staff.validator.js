import Joi from "joi";
import { SALARY_TYPE, STAFF_ROLES } from "../../config/constants.js";
import { isoDate, optionalNumber, personFields, text } from "../common.validator.js";

const staffFields = {
  ...personFields,
  role: Joi.string().valid(...STAFF_ROLES).required().messages({ "any.required": "Choose a role" }),
  joiningDate: isoDate().empty("").allow(null),
  salaryAmount: optionalNumber(0, 10000000),
  salaryType: Joi.string().valid(...Object.values(SALARY_TYPE)).empty("").allow(null),

  // Trainer details (ignored for other roles by the form, harmless if sent)
  specialization: text(255),
  experienceYears: optionalNumber(0, 60).integer(),
  certifications: text(2000),
  bio: text(2000),
};

export const createStaffSchema = Joi.object(staffFields);
export const updateStaffSchema = Joi.object(staffFields);

export const staffListSchema = Joi.object({
  q: Joi.string().trim().max(100).empty(""),
  role: Joi.string().valid(...STAFF_ROLES).empty(""),
  status: Joi.string().valid("active", "inactive").empty(""),
  page: Joi.number().integer().min(1).empty(""),
  limit: Joi.number().integer().min(1).max(100).empty(""),
});

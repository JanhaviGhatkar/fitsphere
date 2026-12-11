import Joi from "joi";
import { ACCESS_LEVEL, FACILITY_CATEGORY, FACILITY_PRICING, PLAN_TYPE } from "../../config/constants.js";
import { flag, optionalFlag, optionalNumber, text } from "../common.validator.js";

export const planSchema = Joi.object({
  name: Joi.string().trim().max(120).required(),
  planType: Joi.string().valid(...Object.values(PLAN_TYPE)).required(),
  // Only used (and required) for custom plans
  durationDays: Joi.number().integer().min(1).max(1825).empty("").when("planType", {
    is: PLAN_TYPE.CUSTOM,
    then: Joi.required().messages({ "any.required": "Enter the number of days for a custom plan" }),
    otherwise: Joi.strip(),
  }),
  price: Joi.number().min(0).max(10000000).precision(2).required(),
  accessLevel: Joi.string().valid(...Object.values(ACCESS_LEVEL)).default(ACCESS_LEVEL.BASIC),
  // Facilities included, each with an optional plan-specific access rule
  facilities: Joi.array()
    .items(
      Joi.object({
        facilityId: Joi.number().integer().positive().required(),
        accessNote: Joi.string().trim().max(255).empty("").allow(null),
      }),
    )
    .max(50),
  // Extra benefits: array (API) or one per line (web form), e.g. "3 free nutrition consultations"
  features: Joi.alternatives().try(Joi.array().items(Joi.string().trim().max(120)).max(20), Joi.string().max(3000).allow("")),
  description: text(2000),
  isActive: optionalFlag(),
});

export const trainingTypeSchema = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: text(1000),
  monthlyFee: Joi.number().min(0).max(1000000).precision(2).required(),
  isActive: optionalFlag(),
});

export const facilitySchema = Joi.object({
  name: Joi.string().trim().max(120).required(),
  category: Joi.string().valid(...Object.values(FACILITY_CATEGORY)).required(),
  description: text(1000),
  // Array of { label, value } (API) or "Label: value" lines (web form)
  specs: Joi.alternatives().try(
    Joi.array().items(Joi.object({ label: Joi.string().trim().max(60).allow(""), value: Joi.string().trim().max(120).required() })).max(20),
    Joi.string().max(3000).allow(""),
  ),
  pricingType: Joi.string().valid(...Object.values(FACILITY_PRICING)).default(FACILITY_PRICING.INCLUDED),
  hourlyRate: Joi.number().min(0).max(1000000).precision(2).empty("").when("pricingType", {
    is: FACILITY_PRICING.HOURLY,
    then: Joi.required().messages({ "any.required": "Enter the price per hour" }),
    otherwise: Joi.strip(),
  }),
  capacity: optionalNumber(1, 10000).integer(),
  timings: text(255),
  isActive: optionalFlag(),
});

export const statusSchema = Joi.object({ isActive: flag() });


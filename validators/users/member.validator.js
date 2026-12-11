import Joi from "joi";
import { ACTIVITY_LEVEL, FITNESS_LEVEL } from "../../config/constants.js";
import {
  flag,
  id,
  isoDate,
  mobile,
  optionalNumber,
  personFields,
  text,
} from "../common.validator.js";

// Profile details (used by onboarding and by "Edit member")
const memberProfile = {
  ...personFields,
  emergencyContactName: text(100),
  emergencyContactPhone: mobile().empty("").allow(null),
  fitnessGoal: text(255),
  activityLevel: Joi.string().valid(...Object.values(ACTIVITY_LEVEL)).empty("").allow(null),
  fitnessLevel: Joi.string().valid(...Object.values(FITNESS_LEVEL)).empty("").allow(null),
  medicalConditions: text(2000),
};

// Plan choice (used by onboarding and by "Renew membership")
const membershipChoice = {
  planId: id().required().messages({ "any.required": "Choose a membership plan" }),
  trainingTypeId: id().required().messages({ "any.required": "Choose a training type" }),
  trainerId: id().empty("").allow(null),
  startDate: isoDate().empty(""),
  discount: optionalNumber(0, 1000000),
  paymentReceived: flag(),
  notes: text(1000),
};

export const onboardMemberSchema = Joi.object({
  ...memberProfile,
  ...membershipChoice,

  // Starting measurements (all optional; height + weight together enable BMI)
  heightCm: optionalNumber(50, 260),
  weightKg: optionalNumber(20, 400),
  bodyFatPercentage: optionalNumber(2, 70),
  chestCm: optionalNumber(30, 250),
  waistCm: optionalNumber(30, 250),
  hipsCm: optionalNumber(30, 250),

  // Must be ticked: member confirmed health details are accurate
  healthDeclaration: Joi.boolean().truthy("1", "on", "yes").valid(true).required().messages({
    "any.only": "Confirm the health declaration",
    "any.required": "Confirm the health declaration",
  }),
})
  .and("heightCm", "weightKg")
  .messages({ "object.and": "Enter both height and weight (or neither)" });

export const updateMemberSchema = Joi.object(memberProfile);

export const renewMembershipSchema = Joi.object(membershipChoice);

export const assignTrainerSchema = Joi.object({
  trainerId: id().empty("").allow(null),
});

export const memberListSchema = Joi.object({
  q: Joi.string().trim().max(100).empty(""),
  status: Joi.string().valid("active", "expiring", "expired", "none", "inactive").empty(""),
  planId: id().empty(""),
  trainerId: id().empty(""),
  page: Joi.number().integer().min(1).empty(""),
  limit: Joi.number().integer().min(1).max(100).empty(""),
});

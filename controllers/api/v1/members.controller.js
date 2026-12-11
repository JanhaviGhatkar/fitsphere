/*
 * JSON API - /api/v1/members
 */
import * as members from "../../../services/users/member.service.js";
import { getPaging } from "../../../utils/helpers/pagination.js";
import { validateBody } from "../../../utils/helpers/validate.js";
import { errorResponse, successResponse } from "../../../utils/response/apiResponse.js";
import { memberListSchema } from "../../../validators/users/member.validator.js";

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/members?q=&status=&planId=&trainerId=&page=&limit=
export const list = wrap(async (req, res) => {
  const { value, errors } = validateBody(memberListSchema, req.query);
  if (errors) return errorResponse(res, "Invalid filters", errors, 400);
  const result = await members.listMembers({ ...value, ...getPaging(value) });
  return successResponse(res, "Members fetched", result);
});

// POST /api/v1/members   (full onboarding)
export const onboard = wrap(async (req, res) => {
  const result = await members.onboardMember(req.body, req.user);
  const message = result.welcome.sent
    ? "Member onboarded. Welcome email sent."
    : "Member onboarded, but the welcome email could not be sent. Share the temporary password with the member.";
  return successResponse(res, message, result, 201);
});

// GET /api/v1/members/:id
export const show = wrap(async (req, res) => {
  return successResponse(res, "Member fetched", await members.getMember(req.params.id));
});

// PUT /api/v1/members/:id
export const update = wrap(async (req, res) => {
  return successResponse(res, "Member updated", await members.updateMember(req.params.id, req.body, req.user));
});

// PATCH /api/v1/members/:id/status   { isActive }
export const setStatus = wrap(async (req, res) => {
  await members.setMemberActive(req.params.id, req.body.isActive, req.user);
  return successResponse(res, req.body.isActive ? "Member activated" : "Member deactivated", null);
});

// POST /api/v1/members/:id/renew
export const renew = wrap(async (req, res) => {
  const subscription = await members.renewMembership(req.params.id, req.body, req.user);
  return successResponse(res, "Membership renewed", subscription, 201);
});

// PATCH /api/v1/members/:id/trainer   { trainerId | null }
export const assignTrainer = wrap(async (req, res) => {
  const trainer = await members.assignTrainer(req.params.id, req.body.trainerId, req.user);
  return successResponse(res, trainer ? "Trainer assigned" : "Trainer removed", { trainerId: trainer?.id || null });
});

// POST /api/v1/members/:id/reset-password
export const resetPassword = wrap(async (req, res) => {
  const result = await members.resetMemberPassword(req.params.id, req.user);
  return successResponse(res, result.sent ? "Temporary password emailed" : "Email failed - share the temporary password", result);
});

/*
 * JSON API - /api/v1/staff
 */
import * as staff from "../../../services/users/staff.service.js";
import { getPaging } from "../../../utils/helpers/pagination.js";
import { validateBody } from "../../../utils/helpers/validate.js";
import { errorResponse, successResponse } from "../../../utils/response/apiResponse.js";
import { staffListSchema } from "../../../validators/users/staff.validator.js";

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/staff?q=&role=&status=&page=&limit=
export const list = wrap(async (req, res) => {
  const { value, errors } = validateBody(staffListSchema, req.query);
  if (errors) return errorResponse(res, "Invalid filters", errors, 400);
  return successResponse(res, "Staff fetched", await staff.listStaff({ ...value, ...getPaging(value) }));
});

// GET /api/v1/staff/trainers   (active trainers, for dropdowns)
export const trainers = wrap(async (req, res) => {
  return successResponse(res, "Trainers fetched", await staff.listTrainers());
});

// GET /api/v1/staff/roles   (roles the caller may assign)
export const roles = wrap(async (req, res) => {
  return successResponse(res, "Roles fetched", staff.assignableRoles(req.user.role));
});

// POST /api/v1/staff
export const create = wrap(async (req, res) => {
  const result = await staff.createStaff(req.body, req.user);
  const message = result.welcome.sent
    ? "Staff account created. Welcome email sent."
    : "Staff account created, but the welcome email could not be sent. Share the temporary password.";
  return successResponse(res, message, result, 201);
});

// GET /api/v1/staff/:id
export const show = wrap(async (req, res) => {
  return successResponse(res, "Staff fetched", await staff.getStaff(req.params.id));
});

// PUT /api/v1/staff/:id
export const update = wrap(async (req, res) => {
  return successResponse(res, "Staff updated", await staff.updateStaff(req.params.id, req.body, req.user));
});

// PATCH /api/v1/staff/:id/status   { isActive }
export const setStatus = wrap(async (req, res) => {
  await staff.setStaffActive(req.params.id, req.body.isActive, req.user);
  return successResponse(res, req.body.isActive ? "Staff activated" : "Staff deactivated", null);
});

// POST /api/v1/staff/:id/reset-password
export const resetPassword = wrap(async (req, res) => {
  const result = await staff.resetStaffPassword(req.params.id, req.user);
  return successResponse(res, result.sent ? "Temporary password emailed" : "Email failed - share the temporary password", result);
});

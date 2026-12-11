/*
 * JSON API - /api/v1/plans, /api/v1/training-types, /api/v1/facilities
 */
import * as plans from "../../../services/memberships/plan.service.js";
import * as facilities from "../../../services/memberships/facility.service.js";
import { priceFor } from "../../../services/memberships/subscription.service.js";
import { successResponse } from "../../../utils/response/apiResponse.js";

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    next(error);
  }
};

/* ---------- Plans ---------- */

// GET /api/v1/plans?active=1
export const listPlans = wrap(async (req, res) => {
  const activeOnly = ["1", "true"].includes(String(req.query.active));
  return successResponse(res, "Plans fetched", await plans.listPlans({ activeOnly }));
});

export const showPlan = wrap(async (req, res) => {
  return successResponse(res, "Plan fetched", await plans.getPlan(req.params.id));
});

export const createPlan = wrap(async (req, res) => {
  return successResponse(res, "Plan created", await plans.createPlan(req.body), 201);
});

export const updatePlan = wrap(async (req, res) => {
  return successResponse(res, "Plan updated", await plans.updatePlan(req.params.id, req.body));
});

export const setPlanStatus = wrap(async (req, res) => {
  await plans.setPlanActive(req.params.id, req.body.isActive);
  return successResponse(res, req.body.isActive ? "Plan activated" : "Plan deactivated", null);
});

// GET /api/v1/plans/:id/quote?trainingTypeId=&discount=   (price preview before onboarding)
export const quote = wrap(async (req, res) => {
  const plan = await plans.getPlan(req.params.id);
  const type = await plans.getTrainingType(req.query.trainingTypeId);
  return successResponse(res, "Price calculated", priceFor(plan, type, Number(req.query.discount) || 0));
});

/* ---------- Training types ---------- */

export const listTrainingTypes = wrap(async (req, res) => {
  const activeOnly = ["1", "true"].includes(String(req.query.active));
  return successResponse(res, "Training types fetched", await plans.listTrainingTypes({ activeOnly }));
});

export const updateTrainingType = wrap(async (req, res) => {
  return successResponse(res, "Training type updated", await plans.updateTrainingType(req.params.id, req.body));
});

/* ---------- Facilities ---------- */

// GET /api/v1/facilities?active=1&grouped=1
export const listFacilities = wrap(async (req, res) => {
  const activeOnly = ["1", "true"].includes(String(req.query.active));
  const list = await facilities.listFacilities({ activeOnly });
  const grouped = ["1", "true"].includes(String(req.query.grouped));
  return successResponse(res, "Facilities fetched", grouped ? facilities.groupByCategory(list) : list);
});

export const showFacility = wrap(async (req, res) => {
  return successResponse(res, "Facility fetched", await facilities.getFacility(req.params.id));
});

export const createFacility = wrap(async (req, res) => {
  return successResponse(res, "Facility created", await facilities.createFacility(req.body), 201);
});

export const updateFacility = wrap(async (req, res) => {
  return successResponse(res, "Facility updated", await facilities.updateFacility(req.params.id, req.body));
});

export const setFacilityStatus = wrap(async (req, res) => {
  await facilities.setFacilityActive(req.params.id, req.body.isActive);
  return successResponse(res, req.body.isActive ? "Facility available" : "Facility hidden", null);
});

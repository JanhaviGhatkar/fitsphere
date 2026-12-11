/*
 * Website: /admin/plans  (view: front office, manage: Super Admin / Admin)
 * Membership plans + training types. Logic in services/memberships/plan.service.js
 */
import { ACCESS_LEVEL, PERMISSIONS, PLAN_TYPE, PLAN_TYPE_DAYS } from "../../../config/constants.js";
import * as plans from "../../../services/memberships/plan.service.js";
import { groupByCategory, listFacilities } from "../../../services/memberships/facility.service.js";
import { validateBody } from "../../../utils/helpers/validate.js";
import { fieldErrors, formErrorFrom, withCheckboxes } from "../../../utils/helpers/form.js";
import { planSchema, trainingTypeSchema } from "../../../validators/memberships/plan.validator.js";

const LAYOUT = "admin";

export const index = async (req, res, next) => {
  try {
    const [planList, trainingTypes] = await Promise.all([plans.listPlans(), plans.listTrainingTypes()]);
    res.page(
      "admin/plans/index",
      {
        title: "Membership Plans",
        plans: planList,
        trainingTypes,
        canManage: PERMISSIONS.MANAGE_PLANS.includes(req.user.role),
      },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

/* ---------------- Plans ---------------- */

/**
 * Plan form. Facilities show as a checklist grouped by category; each ticked one
 * has its own access-note box. Form field names: facility_<id> = "1", facility_note_<id> = "...".
 */
const renderPlanForm = async (res, { plan = null, values = {}, errors = {}, status = 200 }) => {
  const all = await listFacilities();
  const onPlan = new Set((plan?.facilities || []).map((f) => f.id));
  // Hidden facilities only show if this plan already has them
  const available = all.filter((f) => f.isActive || onPlan.has(f.id));

  res.status(status).page(
    "admin/plans/form",
    {
      title: plan ? "Edit plan" : "New plan",
      plan,
      values,
      errors,
      facilityGroups: groupByCategory(available),
      planTypes: Object.values(PLAN_TYPE),
      planTypeDays: PLAN_TYPE_DAYS,
      accessLevels: Object.values(ACCESS_LEVEL),
    },
    LAYOUT,
  );
};

// facility_<id> / facility_note_<id> form fields -> [{ facilityId, accessNote }]
const facilitiesFromBody = (body = {}) =>
  Object.keys(body)
    .map((key) => key.match(/^facility_(\d+)$/))
    .filter((m) => m && body[m[0]] === "1")
    .map((m) => ({ facilityId: Number(m[1]), accessNote: body[`facility_note_${m[1]}`] || "" }));

// Plan -> form values, including the facility ticks + notes
const planToValues = (plan) => {
  const values = { ...plan, features: featuresText(plan.features) };
  for (const f of plan.facilities || []) {
    values[`facility_${f.id}`] = "1";
    values[`facility_note_${f.id}`] = f.accessNote || "";
  }
  return values;
};

const planInput = (req) => ({
  ...withCheckboxes(req.body, ["isActive"]),
  facilities: facilitiesFromBody(req.body),
});

const featuresText = (features) => (Array.isArray(features) ? features.join("\n") : features || "");

export const newPlan = async (req, res, next) => {
  try {
    await renderPlanForm(res, { values: { planType: PLAN_TYPE.MONTHLY, accessLevel: ACCESS_LEVEL.BASIC, isActive: true } });
  } catch (error) {
    next(error);
  }
};

export const createPlan = async (req, res, next) => {
  try {
    const body = planInput(req);
    const { value, errors } = validateBody(planSchema, body);
    if (errors) return renderPlanForm(res, { values: req.body, errors: fieldErrors(errors), status: 400 });
    const plan = await plans.createPlan(value);
    req.flash("success", `Plan "${plan.name}" created.`);
    return res.redirect("/admin/plans");
  } catch (error) {
    try {
      const { errors, status } = formErrorFrom(error);
      return await renderPlanForm(res, { values: req.body, errors, status });
    } catch (unexpected) {
      return next(unexpected);
    }
  }
};

export const editPlan = async (req, res, next) => {
  try {
    const plan = await plans.getPlan(req.params.id);
    await renderPlanForm(res, { plan, values: planToValues(plan) });
  } catch (error) {
    next(error);
  }
};

export const updatePlan = async (req, res, next) => {
  try {
    const plan = await plans.getPlan(req.params.id);
    const body = planInput(req);
    const { value, errors } = validateBody(planSchema, body);
    if (errors) return renderPlanForm(res, { plan, values: req.body, errors: fieldErrors(errors), status: 400 });
    try {
      await plans.updatePlan(plan.id, value);
    } catch (error) {
      const { errors: serviceErrors, status } = formErrorFrom(error);
      return renderPlanForm(res, { plan, values: req.body, errors: serviceErrors, status });
    }
    req.flash("success", `Plan "${value.name}" saved. Existing memberships keep the price they were sold at.`);
    return res.redirect("/admin/plans");
  } catch (error) {
    next(error);
  }
};

export const setPlanStatus = async (req, res, next) => {
  try {
    const activate = req.body.isActive === "1";
    await plans.setPlanActive(req.params.id, activate);
    req.flash("success", activate ? "Plan is available again." : "Plan hidden from onboarding. Existing memberships are not affected.");
    return res.redirect("/admin/plans");
  } catch (error) {
    next(error);
  }
};

/* ---------------- Training types ---------------- */

const renderTypeForm = (res, { type, values, errors = {}, status = 200 }) =>
  res.status(status).page("admin/plans/training-type", { title: "Edit training type", type, values, errors }, LAYOUT);

export const editTrainingType = async (req, res, next) => {
  try {
    const type = await plans.getTrainingType(req.params.id);
    renderTypeForm(res, { type, values: type });
  } catch (error) {
    next(error);
  }
};

export const updateTrainingType = async (req, res, next) => {
  try {
    const type = await plans.getTrainingType(req.params.id);
    const body = withCheckboxes(req.body, ["isActive"]);
    const { value, errors } = validateBody(trainingTypeSchema, body);
    if (errors) return renderTypeForm(res, { type, values: body, errors: fieldErrors(errors), status: 400 });
    await plans.updateTrainingType(type.id, value);
    req.flash("success", `"${value.name}" saved.`);
    return res.redirect("/admin/plans#training-types");
  } catch (error) {
    next(error);
  }
};

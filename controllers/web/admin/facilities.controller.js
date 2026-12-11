/*
 * Website: /admin/facilities  (view: front office, manage: Super Admin / Admin)
 * The gym / sports complex amenities that plans can include.
 */
import { FACILITY_CATEGORY, FACILITY_PRICING, PERMISSIONS } from "../../../config/constants.js";
import * as facilities from "../../../services/memberships/facility.service.js";
import { validateBody } from "../../../utils/helpers/validate.js";
import { fieldErrors, formErrorFrom, withCheckboxes } from "../../../utils/helpers/form.js";
import { facilitySchema } from "../../../validators/memberships/plan.validator.js";

const LAYOUT = "admin";

export const index = async (req, res, next) => {
  try {
    const list = await facilities.listFacilities();
    res.page(
      "admin/facilities/index",
      {
        title: "Facilities",
        groups: facilities.groupByCategory(list),
        total: list.length,
        canManage: PERMISSIONS.MANAGE_PLANS.includes(req.user.role),
      },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

const renderForm = (res, { facility = null, values = {}, errors = {}, status = 200 }) =>
  res.status(status).page(
    "admin/facilities/form",
    {
      title: facility ? "Edit facility" : "New facility",
      facility,
      values,
      errors,
      categories: Object.values(FACILITY_CATEGORY),
      pricingTypes: Object.values(FACILITY_PRICING),
    },
    LAYOUT,
  );

export const newForm = (req, res) =>
  renderForm(res, {
    values: {
      category: req.query.category || FACILITY_CATEGORY.FITNESS,
      pricingType: FACILITY_PRICING.INCLUDED,
      isActive: true,
    },
  });

export const create = async (req, res, next) => {
  const body = withCheckboxes(req.body, ["isActive"]);
  try {
    const { value, errors } = validateBody(facilitySchema, body);
    if (errors) return renderForm(res, { values: body, errors: fieldErrors(errors), status: 400 });
    const facility = await facilities.createFacility(value);
    req.flash("success", `"${facility.name}" added. You can now include it in plans.`);
    return res.redirect("/admin/facilities");
  } catch (error) {
    try {
      const { errors, status } = formErrorFrom(error);
      return renderForm(res, { values: body, errors, status });
    } catch (unexpected) {
      return next(unexpected);
    }
  }
};

export const editForm = async (req, res, next) => {
  try {
    const facility = await facilities.getFacility(req.params.id);
    renderForm(res, { facility, values: { ...facility, specs: facilities.specsText(facility.specs) } });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const facility = await facilities.getFacility(req.params.id);
    const body = withCheckboxes(req.body, ["isActive"]);
    const { value, errors } = validateBody(facilitySchema, body);
    if (errors) return renderForm(res, { facility, values: body, errors: fieldErrors(errors), status: 400 });
    await facilities.updateFacility(facility.id, value);
    req.flash("success", `"${value.name}" saved.`);
    return res.redirect("/admin/facilities");
  } catch (error) {
    next(error);
  }
};

export const setStatus = async (req, res, next) => {
  try {
    const activate = req.body.isActive === "1";
    await facilities.setFacilityActive(req.params.id, activate);
    req.flash(
      "success",
      activate ? "Facility is available again." : "Facility hidden. Plans that already include it keep it.",
    );
    return res.redirect("/admin/facilities");
  } catch (error) {
    next(error);
  }
};

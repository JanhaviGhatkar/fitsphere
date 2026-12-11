/*
 * Website: /admin/staff  (Super Admin, Admin)
 * Logic lives in services/users/staff.service.js
 */
import { GENDER, SALARY_TYPE, STAFF_ROLES } from "../../../config/constants.js";
import * as staff from "../../../services/users/staff.service.js";
import { getPaging } from "../../../utils/helpers/pagination.js";
import { cleanQuery, validateBody } from "../../../utils/helpers/validate.js";
import { today } from "../../../utils/helpers/date.js";
import { fieldErrors, formErrorFrom } from "../../../utils/helpers/form.js";
import {
  createStaffSchema,
  staffListSchema,
  updateStaffSchema,
} from "../../../validators/users/staff.validator.js";

const LAYOUT = "admin";

const formOptions = (actor) => ({
  roles: staff.assignableRoles(actor.role),
  genders: Object.values(GENDER),
  salaryTypes: Object.values(SALARY_TYPE),
});

/* ---------------- List ---------------- */

export const index = async (req, res, next) => {
  try {
    const value = cleanQuery(staffListSchema, req.query);
    const result = await staff.listStaff({ ...value, ...getPaging(value) });
    res.page(
      "admin/staff/index",
      { title: "Staff & Trainers", result, query: value, allRoles: STAFF_ROLES, canCreate: staff.assignableRoles(req.user.role).length > 0 },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

/* ---------------- Create ---------------- */

const renderForm = (req, res, { member = null, values = {}, errors = {}, status = 200 }) =>
  res.status(status).page(
    "admin/staff/form",
    {
      title: member ? "Edit staff" : "Add staff",
      staffMember: member,
      values,
      errors,
      ...formOptions(req.user),
    },
    LAYOUT,
  );

export const newForm = (req, res) =>
  renderForm(req, res, { values: { joiningDate: today(), country: "India", role: req.query.role || "" } });

export const create = async (req, res, next) => {
  try {
    const { value, errors } = validateBody(createStaffSchema, req.body);
    if (errors) return renderForm(req, res, { values: req.body, errors: fieldErrors(errors), status: 400 });

    let result;
    try {
      result = await staff.createStaff(value, req.user);
    } catch (error) {
      const { errors: serviceErrors, status } = formErrorFrom(error);
      return renderForm(req, res, { values: req.body, errors: serviceErrors, status });
    }

    const { staff: created, welcome } = result;
    const name = [created.firstName, created.lastName].filter(Boolean).join(" ");
    if (welcome.sent) {
      req.flash("success", `${name} added as ${created.employeeCode}. Login details were emailed to ${created.email}.`);
      return res.redirect(`/admin/staff/${created.id}`);
    }
    return res.page(
      "admin/shared/credentials",
      {
        title: "Staff added",
        heading: `${name} is added`,
        code: created.employeeCode,
        email: created.email,
        tempPassword: welcome.tempPassword,
        continueUrl: `/admin/staff/${created.id}`,
        continueLabel: "Open staff profile",
      },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

/* ---------------- Profile ---------------- */

export const show = async (req, res, next) => {
  try {
    const member = await staff.getStaff(req.params.id);
    res.page(
      "admin/staff/show",
      {
        title: [member.firstName, member.lastName].filter(Boolean).join(" "),
        staffMember: member,
        canManage: staff.assignableRoles(req.user.role).includes(member.role.name),
        isSelf: member.user.id === req.user.id,
      },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

/* ---------------- Edit ---------------- */

export const editForm = async (req, res, next) => {
  try {
    const member = await staff.getStaff(req.params.id);
    renderForm(req, res, { member, values: { ...member, role: member.role.name } });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const member = await staff.getStaff(req.params.id);
    const { value, errors } = validateBody(updateStaffSchema, req.body);
    if (errors) return renderForm(req, res, { member, values: req.body, errors: fieldErrors(errors), status: 400 });

    try {
      await staff.updateStaff(member.id, value, req.user);
    } catch (error) {
      const { errors: serviceErrors, status } = formErrorFrom(error);
      return renderForm(req, res, { member, values: req.body, errors: serviceErrors, status });
    }
    req.flash("success", "Staff details saved.");
    return res.redirect(`/admin/staff/${member.id}`);
  } catch (error) {
    next(error);
  }
};

/* ---------------- Actions ---------------- */

const action = (fn) => async (req, res) => {
  const back = `/admin/staff/${Number(req.params.id) || ""}`;
  try {
    const message = await fn(req, res);
    if (message === null) return undefined;
    req.flash("success", message);
  } catch (error) {
    if (!error.statusCode || error.statusCode >= 500) {
      req.log.error(`Staff action failed: ${error.message}`, { stack: error.stack });
      req.flash("error", "Something went wrong. Please try again.");
    } else {
      req.flash("error", error.message);
    }
  }
  return res.redirect(back);
};

export const setStatus = action(async (req) => {
  const activate = req.body.isActive === "1";
  await staff.setStaffActive(req.params.id, activate, req.user);
  return activate ? "Account reactivated." : "Account deactivated. They can no longer sign in.";
});

export const resetPassword = action(async (req, res) => {
  const result = await staff.resetStaffPassword(req.params.id, req.user);
  if (result.sent) return `A new temporary password was emailed to ${result.email}.`;
  res.page(
    "admin/shared/credentials",
    {
      title: "Password reset",
      heading: "Temporary password created",
      email: result.email,
      tempPassword: result.tempPassword,
      continueUrl: `/admin/staff/${Number(req.params.id)}`,
      continueLabel: "Back to staff profile",
    },
    LAYOUT,
  );
  return null;
});

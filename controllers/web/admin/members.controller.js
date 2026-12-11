/*
 * Website: /admin/members  (Super Admin, Admin, Manager, Receptionist)
 * Renders pages / redirects only. Logic lives in services/users/member.service.js
 */
import { ACTIVITY_LEVEL, FITNESS_GOALS, FITNESS_LEVEL, GENDER } from "../../../config/constants.js";
import * as members from "../../../services/users/member.service.js";
import { listPlans, listTrainingTypes } from "../../../services/memberships/plan.service.js";
import { listTrainers } from "../../../services/users/staff.service.js";
import { getPaging } from "../../../utils/helpers/pagination.js";
import { cleanQuery, validateBody } from "../../../utils/helpers/validate.js";
import { today } from "../../../utils/helpers/date.js";
import { fieldErrors, formErrorFrom } from "../../../utils/helpers/form.js";
import { fmtDate } from "../../../utils/helpers/view.js";
import {
  assignTrainerSchema,
  memberListSchema,
  onboardMemberSchema,
  renewMembershipSchema,
  updateMemberSchema,
} from "../../../validators/users/member.validator.js";

const LAYOUT = "admin";

// Which wizard step each field lives on (so the form re-opens on the step with the error)
const STEP_OF = {
  firstName: 1, lastName: 1, gender: 1, dob: 1, email: 1, phone: 1,
  addressLine1: 2, addressLine2: 2, city: 2, state: 2, country: 2, pincode: 2,
  emergencyContactName: 2, emergencyContactPhone: 2,
  fitnessGoal: 3, activityLevel: 3, fitnessLevel: 3, medicalConditions: 3,
  heightCm: 3, weightKg: 3, bodyFatPercentage: 3, chestCm: 3, waistCm: 3, hipsCm: 3, healthDeclaration: 3,
  planId: 4, trainingTypeId: 4, trainerId: 4, startDate: 4, discount: 4, paymentReceived: 4, notes: 4,
};

const options = {
  genders: Object.values(GENDER),
  activityLevels: Object.values(ACTIVITY_LEVEL),
  fitnessLevels: Object.values(FITNESS_LEVEL),
  fitnessGoals: FITNESS_GOALS,
};

const membershipOptions = async () => {
  const [plans, trainingTypes, trainers] = await Promise.all([
    listPlans({ activeOnly: true }),
    listTrainingTypes({ activeOnly: true }),
    listTrainers(),
  ]);
  return { plans, trainingTypes, trainers };
};

/* ---------------- List ---------------- */

export const index = async (req, res, next) => {
  try {
    const value = cleanQuery(memberListSchema, req.query);
    const [result, plans, trainers] = await Promise.all([
      members.listMembers({ ...value, ...getPaging(value) }),
      listPlans(),
      listTrainers(),
    ]);
    res.page("admin/members/index", { title: "Members", result, query: value, plans, trainers }, LAYOUT);
  } catch (error) {
    next(error);
  }
};

/* ---------------- Onboarding wizard ---------------- */

const renderWizard = async (res, { values = {}, errors = {}, status = 200 } = {}) => {
  const firstErrorStep = Math.min(
    ...Object.keys(errors).map((f) => STEP_OF[f] || (f === "_form" ? 5 : 3)),
    5,
  );
  res.status(status).page(
    "admin/members/new",
    {
      title: "Onboard member",
      values: { startDate: today(), country: "India", ...values },
      errors,
      startStep: Object.keys(errors).length ? firstErrorStep : 1,
      today: today(),
      ...options,
      ...(await membershipOptions()),
    },
    LAYOUT,
  );
};

export const newForm = async (req, res, next) => {
  try {
    await renderWizard(res);
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const { value, errors } = validateBody(onboardMemberSchema, req.body);
    if (errors) {
      // Object-level rule (height + weight together) has no field - show it on height
      const mapped = fieldErrors(errors.map((e) => (e.field ? e : { ...e, field: "heightCm" })));
      return renderWizard(res, { values: req.body, errors: mapped, status: 400 });
    }

    let result;
    try {
      result = await members.onboardMember(value, req.user);
    } catch (error) {
      const { errors: serviceErrors, status } = formErrorFrom(error);
      return renderWizard(res, { values: req.body, errors: serviceErrors, status });
    }

    const name = [result.member.firstName, result.member.lastName].filter(Boolean).join(" ");
    if (result.welcome.sent) {
      req.flash("success", `${name} is onboarded as ${result.member.memberCode}. Login details were emailed to ${result.member.email}.`);
      return res.redirect(`/admin/members/${result.member.id}`);
    }

    // Email failed: show the temporary password once so the front desk can hand it over
    return res.page(
      "admin/shared/credentials",
      {
        title: "Member onboarded",
        heading: `${name} is onboarded`,
        code: result.member.memberCode,
        email: result.member.email,
        tempPassword: result.welcome.tempPassword,
        continueUrl: `/admin/members/${result.member.id}`,
        continueLabel: "Open member profile",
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
    const data = await members.getMember(req.params.id);
    res.page(
      "admin/members/show",
      {
        title: [data.member.firstName, data.member.lastName].filter(Boolean).join(" "),
        ...data,
        ...(await membershipOptions()),
        renewValues: {},
        errors: {},
        today: today(),
      },
      LAYOUT,
    );
  } catch (error) {
    next(error);
  }
};

/* ---------------- Edit ---------------- */

const renderEdit = async (res, member, { values, errors = {}, status = 200 }) =>
  res.status(status).page(
    "admin/members/edit",
    { title: "Edit member", member, values, errors, ...options },
    LAYOUT,
  );

export const editForm = async (req, res, next) => {
  try {
    const { member } = await members.getMember(req.params.id);
    await renderEdit(res, member, { values: member });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const { member } = await members.getMember(req.params.id);
    const { value, errors } = validateBody(updateMemberSchema, req.body);
    if (errors) return renderEdit(res, member, { values: req.body, errors: fieldErrors(errors), status: 400 });

    try {
      await members.updateMember(member.id, value, req.user);
    } catch (error) {
      const { errors: serviceErrors, status } = formErrorFrom(error);
      return renderEdit(res, member, { values: req.body, errors: serviceErrors, status });
    }
    req.flash("success", "Member details saved.");
    return res.redirect(`/admin/members/${member.id}`);
  } catch (error) {
    next(error);
  }
};

/* ---------------- Actions from the profile page ---------------- */

// Small helper: run an action, flash the result, go back to the profile
const action = (fn) => async (req, res) => {
  const back = `/admin/members/${Number(req.params.id) || ""}`;
  try {
    const message = await fn(req, res);
    if (message === null) return undefined; // fn already responded
    req.flash("success", message);
  } catch (error) {
    if (!error.statusCode || error.statusCode >= 500) {
      req.log.error(`Member action failed: ${error.message}`, { stack: error.stack });
      req.flash("error", "Something went wrong. Please try again.");
    } else {
      req.flash("error", error.message);
    }
  }
  return res.redirect(back);
};

export const setStatus = action(async (req) => {
  const activate = req.body.isActive === "1";
  await members.setMemberActive(req.params.id, activate, req.user);
  return activate ? "Member reactivated. They can sign in again." : "Member deactivated. They can no longer sign in.";
});

export const renew = action(async (req) => {
  const { value, errors } = validateBody(renewMembershipSchema, req.body);
  if (errors) {
    const err = new Error(errors[0].message);
    err.statusCode = 400;
    throw err;
  }
  const sub = await members.renewMembership(req.params.id, value, req.user);
  return `Membership added: ${sub.plan.name}, ${fmtDate(sub.startDate)} to ${fmtDate(sub.endDate)}.`;
});

export const assignTrainer = action(async (req) => {
  const { value } = validateBody(assignTrainerSchema, req.body);
  const trainer = await members.assignTrainer(req.params.id, value.trainerId, req.user);
  return trainer ? `Trainer ${trainer.firstName} assigned.` : "Trainer removed.";
});

export const resetPassword = action(async (req, res) => {
  const result = await members.resetMemberPassword(req.params.id, req.user);
  if (result.sent) return `A new temporary password was emailed to ${result.email}.`;

  res.page(
    "admin/shared/credentials",
    {
      title: "Password reset",
      heading: "Temporary password created",
      email: result.email,
      tempPassword: result.tempPassword,
      continueUrl: `/admin/members/${Number(req.params.id)}`,
      continueLabel: "Back to member",
    },
    LAYOUT,
  );
  return null;
});

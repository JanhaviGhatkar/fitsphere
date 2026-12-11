import { Brackets } from "typeorm";
import { randomUUID } from "crypto";
import { AppDataSource } from "../../config/db.js";
import {
  CODE_PREFIX,
  DB_TABLES_PREFIX,
  EXPIRY_WARNING_DAYS,
  ROLES,
  SUBSCRIPTION_STATUS,
  USER_TYPE,
} from "../../config/constants.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { generateCode } from "../../utils/generators/memberCode.js";
import { calculateBMI } from "../../utils/calculators/bmi.js";
import { likeTerm, paged } from "../../utils/helpers/pagination.js";
import { addDays, today } from "../../utils/helpers/date.js";
import { logger } from "../../utils/logger/logger.js";
import {
  createAccount,
  resetToTempPassword,
  sendWelcome,
  setAccountActive,
  updateAccountContact,
} from "./account.service.js";
import {
  createSubscription,
  describeSubscription,
  latestSubscriptions,
  resolveMembershipChoice,
} from "../memberships/subscription.service.js";
import { getPlan } from "../memberships/plan.service.js";

const SUBS = `${DB_TABLES_PREFIX}subscriptions`;
const memberRepo = (manager = AppDataSource.manager) => manager.getRepository("Member");

const profileFields = (data) => ({
  firstName: data.firstName,
  lastName: data.lastName || null,
  gender: data.gender || null,
  dob: data.dob || null,
  addressLine1: data.addressLine1 || null,
  addressLine2: data.addressLine2 || null,
  city: data.city || null,
  state: data.state || null,
  country: data.country || null,
  pincode: data.pincode || null,
  emergencyContactName: data.emergencyContactName || null,
  emergencyContactPhone: data.emergencyContactPhone || null,
  fitnessGoal: data.fitnessGoal || null,
  activityLevel: data.activityLevel || null,
  fitnessLevel: data.fitnessLevel || null,
  medicalConditions: data.medicalConditions || null,
});

/**
 * Full onboarding in ONE transaction:
 *   login account -> member profile (FSM code) -> first body measurement -> subscription
 * If any step fails, nothing is saved. The welcome email goes out after commit.
 *
 * @returns {{ member, subscription, welcome: { sent, tempPassword? } }}
 */
export const onboardMember = async (data, actor) => {
  const result = await AppDataSource.transaction(async (manager) => {
    // Check the plan choice first so a bad choice doesn't leave half an account
    const choice = await resolveMembershipChoice(manager, data);

    const { user, tempPassword } = await createAccount(manager, {
      email: data.email,
      phone: data.phone,
      userType: USER_TYPE.MEMBER,
    });

    const repo = memberRepo(manager);
    const member = await repo.save({
      ...profileFields(data),
      memberCode: `TMP-${randomUUID()}`,
      email: user.email,
      phone: user.phone,
      joiningDate: data.startDate || today(),
      user: { id: user.id },
      onboardedBy: actor.profileId && actor.role !== ROLES.MEMBER ? { id: actor.profileId } : null,
    });
    member.memberCode = generateCode(CODE_PREFIX.MEMBER, member.id);
    await repo.update(member.id, { memberCode: member.memberCode });

    // Starting measurements (optional, but needed for BMI / progress tracking)
    if (data.heightCm && data.weightKg) {
      await manager.getRepository("MemberProgress").save({
        member: { id: member.id },
        height: data.heightCm,
        weight: data.weightKg,
        bmi: calculateBMI(data.weightKg, data.heightCm),
        bodyFatPercentage: data.bodyFatPercentage ?? null,
        chest: data.chestCm ?? null,
        waist: data.waistCm ?? null,
        hips: data.hipsCm ?? null,
        notes: "Initial assessment at onboarding",
      });
    }

    const subscription = await createSubscription(manager, {
      member,
      ...choice,
      startDate: data.startDate,
      discount: data.discount,
      paid: data.paymentReceived,
      notes: data.notes,
      createdBy: actor.role !== ROLES.MEMBER ? actor.profileId : null,
    });

    return { member, subscription: { ...subscription, ...choice }, tempPassword };
  });

  const welcome = await sendWelcome({
    email: result.member.email,
    name: result.member.firstName,
    tempPassword: result.tempPassword,
    roleLabel: "Member",
    code: result.member.memberCode,
  });

  logger.info("Member onboarded", {
    memberId: result.member.id,
    planId: result.subscription.plan.id,
    by: actor.id,
    emailSent: welcome.sent,
  });

  return {
    member: result.member,
    subscription: describeSubscription(result.subscription),
    welcome: welcome.sent ? { sent: true } : { sent: false, tempPassword: result.tempPassword },
  };
};

/**
 * Members list with search and filters.
 * status: active | expiring | expired | none | inactive
 */
export const listMembers = async ({ q, status, planId, trainerId, page, limit, skip }) => {
  const now = today();
  const soon = addDays(now, EXPIRY_WARNING_DAYS);
  const activeSub = `EXISTS (SELECT 1 FROM ${SUBS} s WHERE s.member_id = m.id AND s.status <> 'cancelled'
                     AND s.start_date <= :now AND s.end_date >= :now`;

  const qb = memberRepo()
    .createQueryBuilder("m")
    .orderBy("m.createdAt", "DESC")
    .skip(skip)
    .take(limit)
    .setParameters({ now, soon });

  if (q) {
    qb.andWhere(
      new Brackets((w) => {
        w.where("CONCAT_WS(' ', m.firstName, m.lastName) ILIKE :q", { q: likeTerm(q) })
          .orWhere("m.email ILIKE :q")
          .orWhere("m.phone ILIKE :q")
          .orWhere("m.memberCode ILIKE :q");
      }),
    );
  }

  if (status === "inactive") qb.andWhere("m.isActive = false");
  if (["active", "expiring", "expired", "none"].includes(status)) qb.andWhere("m.isActive = true");
  if (status === "active") qb.andWhere(`${activeSub})`);
  if (status === "expiring") qb.andWhere(`${activeSub} AND s.end_date <= :soon)`);
  if (status === "expired") {
    qb.andWhere(`EXISTS (SELECT 1 FROM ${SUBS} s WHERE s.member_id = m.id)`).andWhere(
      `NOT EXISTS (SELECT 1 FROM ${SUBS} s WHERE s.member_id = m.id AND s.status <> 'cancelled' AND s.end_date >= :now)`,
    );
  }
  if (status === "none") qb.andWhere(`NOT EXISTS (SELECT 1 FROM ${SUBS} s WHERE s.member_id = m.id)`);

  if (planId) {
    qb.andWhere(`${activeSub} AND s.membership_plan_id = :planId)`, { planId: Number(planId) });
  }
  if (trainerId) {
    qb.andWhere(`${activeSub} AND s.personal_trainer_id = :trainerId)`, { trainerId: Number(trainerId) });
  }

  const [members, total] = await qb.getManyAndCount();
  const subs = await latestSubscriptions(members.map((m) => m.id));
  const items = members.map((m) => ({ ...m, membership: subs.get(m.id) || null }));

  return paged(items, total, { page, limit });
};

export const getMember = async (id) => {
  const member = await memberRepo().findOne({
    where: { id: Number(id) || 0 },
    relations: { user: true, onboardedBy: true },
  });
  if (!member) throw new AppError("Member not found", 404);

  const history = await AppDataSource.getRepository("Subscription").find({
    where: { member: { id: member.id } },
    relations: { plan: true, trainingType: true, personalTrainer: true, createdBy: true },
    order: { endDate: "DESC", id: "DESC" },
  });
  const subscriptions = history.map(describeSubscription);

  const progress = await AppDataSource.getRepository("MemberProgress").find({
    where: { member: { id: member.id } },
    order: { recordedAt: "DESC" },
    take: 5,
  });

  // Current = active one, else the next upcoming one, else the latest
  const current =
    subscriptions.find((s) => s.status === SUBSCRIPTION_STATUS.ACTIVE) ||
    subscriptions.find((s) => s.status === SUBSCRIPTION_STATUS.UPCOMING) ||
    subscriptions[0] ||
    null;

  // What the current plan includes (facilities + access notes) for the profile page
  if (current) current.plan = await getPlan(current.plan.id);

  return { member, current, subscriptions, progress };
};

export const updateMember = async (id, data, actor) => {
  const { member } = await getMember(id);

  await AppDataSource.transaction(async (manager) => {
    const contact = await updateAccountContact(manager, member.user.id, {
      email: data.email,
      phone: data.phone,
    });
    await memberRepo(manager).save({ id: member.id, ...profileFields(data), ...contact });
  });

  logger.info("Member updated", { memberId: member.id, by: actor.id });
  return getMember(id);
};

export const setMemberActive = async (id, isActive, actor) => {
  const { member } = await getMember(id);
  await AppDataSource.transaction(async (manager) => {
    await memberRepo(manager).update(member.id, { isActive });
    await setAccountActive(manager, member.user.id, isActive);
  });
  logger.info(`Member ${isActive ? "activated" : "deactivated"}`, { memberId: member.id, by: actor.id });
};

export const resetMemberPassword = async (id, actor) => {
  const { member } = await getMember(id);
  const result = await resetToTempPassword(member.user.id, { name: member.firstName, roleLabel: "Member" });
  logger.info("Member password reset", { memberId: member.id, by: actor.id, emailSent: result.sent });
  return result.sent ? { sent: true, email: result.email } : result;
};

/**
 * Renew or change plan. Starts the day after the current membership ends
 * (no lost days), or today if there's no running membership.
 */
export const renewMembership = async (id, data, actor) => {
  const { member, subscriptions } = await getMember(id);
  if (!member.isActive) throw new AppError("Activate the member before renewing", 400);

  const running = subscriptions
    .filter((s) => [SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.UPCOMING].includes(s.status))
    .sort((a, b) => (a.endDate < b.endDate ? 1 : -1))[0];
  const startDate = data.startDate || (running ? addDays(running.endDate, 1) : today());

  const subscription = await AppDataSource.transaction(async (manager) => {
    const choice = await resolveMembershipChoice(manager, data);
    const saved = await createSubscription(manager, {
      member,
      ...choice,
      startDate,
      discount: data.discount,
      paid: data.paymentReceived,
      notes: data.notes,
      createdBy: actor.profileId,
    });
    return { ...saved, ...choice };
  });

  logger.info("Membership renewed", { memberId: member.id, subscriptionId: subscription.id, by: actor.id });
  return describeSubscription(subscription);
};

/**
 * Assign / change / remove the trainer on the member's current membership.
 */
export const assignTrainer = async (id, trainerId, actor) => {
  const { member, current } = await getMember(id);
  if (!current || ![SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.UPCOMING].includes(current.status)) {
    throw new AppError("This member has no active membership to assign a trainer to", 400);
  }
  if (!current.trainingType.requiresTrainer && !current.trainingType.allowsTrainer) {
    throw new AppError(`${current.trainingType.name} doesn't include a trainer. Renew with a different training type.`, 400);
  }
  if (!trainerId && current.trainingType.requiresTrainer) {
    throw new AppError(`${current.trainingType.name} needs a trainer`, 400);
  }

  let trainer = null;
  if (trainerId) {
    trainer = await AppDataSource.getRepository("Management").findOne({
      where: { id: Number(trainerId), isActive: true, role: { name: ROLES.TRAINER } },
    });
    if (!trainer) throw new AppError("Choose an active trainer", 400);
  }

  await AppDataSource.getRepository("Subscription").update(current.id, {
    personalTrainer: trainer ? { id: trainer.id } : null,
  });
  logger.info("Trainer assigned", { memberId: member.id, trainerId: trainer?.id || null, by: actor.id });
  return trainer;
};

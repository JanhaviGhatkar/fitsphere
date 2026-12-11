import { AppDataSource } from "../../config/db.js";
import {
  EXPIRY_WARNING_DAYS,
  PAYMENT_STATUS,
  ROLES,
  SUBSCRIPTION_STATUS,
} from "../../config/constants.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { addDays, asDateString, daysBetween, today } from "../../utils/helpers/date.js";

const round2 = (n) => Math.round(Number(n) * 100) / 100;

/**
 * Price breakdown for a plan + training type. Used by onboarding (server side)
 * and mirrored in public/js/onboarding.js for the live summary.
 *   training fee = monthly fee x number of months in the plan (min 1)
 */
export const priceFor = (plan, trainingType, discount = 0) => {
  const months = Math.max(1, Math.round(plan.durationDays / 30));
  const planPrice = round2(plan.price);
  const trainingFee = round2(Number(trainingType.monthlyFee || 0) * months);
  const gross = round2(planPrice + trainingFee);
  const safeDiscount = Math.min(round2(discount || 0), gross);
  return { months, planPrice, trainingFee, discount: safeDiscount, totalAmount: round2(gross - safeDiscount) };
};

/**
 * Real status from the dates (only "cancelled" is stored by hand),
 * plus days left and an "expiring soon" flag for badges.
 */
export const describeSubscription = (sub) => {
  if (!sub) return null;
  const start = asDateString(sub.startDate);
  const end = asDateString(sub.endDate);
  const now = today();

  let status = sub.status;
  if (status !== SUBSCRIPTION_STATUS.CANCELLED) {
    if (now < start) status = SUBSCRIPTION_STATUS.UPCOMING;
    else if (now > end) status = SUBSCRIPTION_STATUS.EXPIRED;
    else status = SUBSCRIPTION_STATUS.ACTIVE;
  }
  const daysLeft = status === SUBSCRIPTION_STATUS.ACTIVE ? daysBetween(now, end) : null;

  return {
    ...sub,
    startDate: start,
    endDate: end,
    status,
    daysLeft,
    expiringSoon: daysLeft !== null && daysLeft <= EXPIRY_WARNING_DAYS,
  };
};

/**
 * Loads + checks plan, training type and trainer for a new subscription.
 * Shared by onboarding and renewals.
 */
export const resolveMembershipChoice = async (manager, { planId, trainingTypeId, trainerId }) => {
  const plan = await manager.getRepository("MembershipPlan").findOneBy({ id: planId, isActive: true });
  if (!plan) {
    const err = new AppError("Choose an active membership plan", 400);
    err.field = "planId";
    throw err;
  }

  const trainingType = await manager
    .getRepository("TrainingType")
    .findOneBy({ id: trainingTypeId, isActive: true });
  if (!trainingType) {
    const err = new AppError("Choose an available training type", 400);
    err.field = "trainingTypeId";
    throw err;
  }

  let trainer = null;
  if (trainerId && (trainingType.requiresTrainer || trainingType.allowsTrainer)) {
    trainer = await manager.getRepository("Management").findOne({
      where: { id: trainerId, isActive: true, role: { name: ROLES.TRAINER } },
      relations: { role: true },
    });
    if (!trainer) {
      const err = new AppError("Choose an active trainer", 400);
      err.field = "trainerId";
      throw err;
    }
  }
  if (trainingType.requiresTrainer && !trainer) {
    const err = new AppError(`${trainingType.name} needs a trainer to be assigned`, 400);
    err.field = "trainerId";
    throw err;
  }

  return { plan, trainingType, trainer };
};

/**
 * Creates a subscription inside the caller's transaction.
 */
export const createSubscription = async (
  manager,
  { member, plan, trainingType, trainer, startDate, discount, paid, notes, createdBy },
) => {
  const start = startDate || today();
  const price = priceFor(plan, trainingType, discount);

  return manager.getRepository("Subscription").save({
    member: { id: member.id },
    plan: { id: plan.id },
    trainingType: { id: trainingType.id },
    personalTrainer: trainer ? { id: trainer.id } : null,
    createdBy: createdBy ? { id: createdBy } : null,
    startDate: start,
    // A 30-day plan starting on the 1st ends on the 30th
    endDate: addDays(start, plan.durationDays - 1),
    status: start > today() ? SUBSCRIPTION_STATUS.UPCOMING : SUBSCRIPTION_STATUS.ACTIVE,
    planPrice: price.planPrice,
    trainingFee: price.trainingFee,
    discount: price.discount,
    totalAmount: price.totalAmount,
    paymentStatus: paid ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
    notes: notes || null,
  });
};

// Newest subscription for each member (for lists) - one query
export const latestSubscriptions = async (memberIds) => {
  if (!memberIds.length) return new Map();
  const rows = await AppDataSource.getRepository("Subscription")
    .createQueryBuilder("s")
    .leftJoinAndSelect("s.plan", "plan")
    .leftJoinAndSelect("s.trainingType", "trainingType")
    .leftJoinAndSelect("s.personalTrainer", "trainer")
    .leftJoin("s.member", "m")
    .addSelect("m.id")
    .where("m.id IN (:...ids)", { ids: memberIds })
    .orderBy("s.endDate", "DESC")
    .addOrderBy("s.id", "DESC")
    .getMany();

  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.member.id)) map.set(row.member.id, describeSubscription(row));
  }
  return map;
};

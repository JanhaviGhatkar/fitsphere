import { AppDataSource } from "../../config/db.js";
import { PLAN_TYPE, PLAN_TYPE_DAYS } from "../../config/constants.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { CATEGORY_ORDER } from "./facility.service.js";

const plans = () => AppDataSource.getRepository("MembershipPlan");
const types = () => AppDataSource.getRepository("TrainingType");

/* ---------------- Membership plans ---------------- */

// Flattens plan.planFacilities into plan.facilities = [{ id, name, category, pricingType, hourlyRate, accessNote, ... }]
// sorted like the Facilities page, so every screen shows them the same way.
const withFacilities = (plan) => {
  if (!plan) return plan;
  const { planFacilities = [], ...rest } = plan;
  const facilities = planFacilities
    .filter((pf) => pf.facility)
    .map((pf) => ({ ...pf.facility, accessNote: pf.accessNote || null }))
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name),
    );
  return { ...rest, facilities };
};

export const listPlans = async ({ activeOnly = false } = {}) => {
  const rows = await plans().find({
    where: activeOnly ? { isActive: true } : {},
    relations: { planFacilities: { facility: true } },
    order: { isActive: "DESC", durationDays: "ASC", price: "ASC" },
  });
  return rows.map(withFacilities);
};

export const getPlan = async (id) => {
  const plan = await plans().findOne({
    where: { id: Number(id) || 0 },
    relations: { planFacilities: { facility: true } },
  });
  if (!plan) throw new AppError("Membership plan not found", 404);
  return withFacilities(plan);
};

// Fixed plan types get their standard length; "custom" uses the number entered
const durationFor = (data) =>
  data.planType === PLAN_TYPE.CUSTOM ? data.durationDays : PLAN_TYPE_DAYS[data.planType];

// Extra benefits: array (API) or one per line (web form)
const toFeatures = (features) => {
  if (Array.isArray(features)) return features.map((f) => String(f).trim()).filter(Boolean);
  return String(features || "")
    .split(/\r?\n/)
    .map((f) => f.trim())
    .filter(Boolean);
};

/**
 * Replaces the plan's facilities with the given list (inside a transaction).
 * Only active facilities can be newly added; ones already on the plan may stay even if hidden.
 * @param {Array<{ facilityId: number, accessNote?: string }>} list
 */
const saveFacilities = async (manager, planId, list = [], keepIds = []) => {
  const unique = [...new Map(list.map((f) => [Number(f.facilityId), f])).values()];
  const ids = unique.map((f) => Number(f.facilityId));

  if (ids.length) {
    const found = await manager
      .getRepository("Facility")
      .createQueryBuilder("f")
      .where("f.id IN (:...ids)", { ids })
      .getMany();
    const usable = new Set(found.filter((f) => f.isActive || keepIds.includes(f.id)).map((f) => f.id));
    const bad = ids.filter((id) => !usable.has(id));
    if (bad.length) {
      const err = new AppError("Some selected facilities don't exist or are hidden. Refresh and try again.", 400);
      err.field = "facilities";
      throw err;
    }
  }

  const repo = manager.getRepository("PlanFacility");
  await repo.createQueryBuilder().delete().where("membership_plan_id = :planId", { planId }).execute();
  if (unique.length) {
    await repo.save(
      unique.map((f) => ({
        plan: { id: planId },
        facility: { id: Number(f.facilityId) },
        accessNote: f.accessNote ? String(f.accessNote).trim().slice(0, 255) || null : null,
      })),
    );
  }
};

export const createPlan = async (data) => {
  const id = await AppDataSource.transaction(async (manager) => {
    const saved = await manager.getRepository("MembershipPlan").save({
      name: data.name,
      planType: data.planType,
      durationDays: durationFor(data),
      price: data.price,
      accessLevel: data.accessLevel,
      features: toFeatures(data.features),
      description: data.description || null,
      isActive: data.isActive ?? true,
    });
    await saveFacilities(manager, saved.id, data.facilities || []);
    return saved.id;
  });
  return getPlan(id);
};

export const updatePlan = async (id, data) => {
  const existing = await getPlan(id);
  await AppDataSource.transaction(async (manager) => {
    await manager.getRepository("MembershipPlan").update(existing.id, {
      name: data.name,
      planType: data.planType,
      durationDays: durationFor(data),
      price: data.price,
      accessLevel: data.accessLevel,
      // Not sent = keep what's there
      features: data.features === undefined ? existing.features : toFeatures(data.features),
      description: data.description === undefined ? existing.description : data.description || null,
      isActive: data.isActive ?? existing.isActive,
    });
    if (data.facilities !== undefined) {
      await saveFacilities(manager, existing.id, data.facilities, existing.facilities.map((f) => f.id));
    }
  });
  return getPlan(id);
};

// Plans are never deleted (old subscriptions point at them) - only switched off
export const setPlanActive = async (id, isActive) => {
  await getPlan(id);
  await plans().update(Number(id), { isActive });
};

/* ---------------- Training types ---------------- */

export const listTrainingTypes = ({ activeOnly = false } = {}) =>
  types().find({
    where: activeOnly ? { isActive: true } : {},
    order: { sortOrder: "ASC", id: "ASC" },
  });

export const getTrainingType = async (id) => {
  const type = await types().findOneBy({ id: Number(id) || 0 });
  if (!type) throw new AppError("Training type not found", 404);
  return type;
};

// Code and trainer rules are fixed; name, description, fee and status are editable
export const updateTrainingType = async (id, data) => {
  const existing = await getTrainingType(id);
  await types().update(Number(id), {
    name: data.name,
    description: data.description || null,
    monthlyFee: data.monthlyFee,
    isActive: data.isActive ?? existing.isActive,
  });
  return getTrainingType(id);
};

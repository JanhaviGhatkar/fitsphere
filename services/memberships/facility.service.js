import { AppDataSource } from "../../config/db.js";
import { FACILITY_CATEGORY, FACILITY_PRICING } from "../../config/constants.js";
import { AppError } from "../../utils/response/apiResponse.js";

const repo = () => AppDataSource.getRepository("Facility");

// Display order of categories on every screen
export const CATEGORY_ORDER = Object.values(FACILITY_CATEGORY);

/**
 * "Size: 25 m x 12 m\nDepth: 3.5 - 6 ft"  ->  [{ label: "Size", value: "25 m x 12 m" }, ...]
 * Also accepts an array of { label, value } (API).
 * A line without ":" becomes a value with no label.
 */
export const parseSpecs = (specs) => {
  if (Array.isArray(specs)) {
    return specs
      .map((s) => ({ label: String(s.label || "").trim(), value: String(s.value || "").trim() }))
      .filter((s) => s.value)
      .slice(0, 20);
  }
  return String(specs || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((line) => {
      const i = line.indexOf(":");
      return i > 0
        ? { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() }
        : { label: "", value: line };
    })
    .filter((s) => s.value);
};

export const specsText = (specs) =>
  (specs || []).map((s) => (s.label ? `${s.label}: ${s.value}` : s.value)).join("\n");

const fields = (data) => ({
  name: data.name,
  category: data.category,
  description: data.description || null,
  specs: parseSpecs(data.specs),
  pricingType: data.pricingType,
  // Hourly rate only makes sense for hourly facilities
  hourlyRate: data.pricingType === FACILITY_PRICING.HOURLY ? data.hourlyRate : null,
  capacity: data.capacity ?? null,
  timings: data.timings || null,
});

export const listFacilities = async ({ activeOnly = false } = {}) => {
  const rows = await repo().find({
    where: activeOnly ? { isActive: true } : {},
    order: { sortOrder: "ASC", name: "ASC" },
  });
  return rows.sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name),
  );
};

// { fitness: [...], wellness: [...], ... } in display order, empty categories left out
export const groupByCategory = (facilities) =>
  CATEGORY_ORDER.map((category) => ({
    category,
    items: facilities.filter((f) => f.category === category),
  })).filter((g) => g.items.length);

export const getFacility = async (id) => {
  const facility = await repo().findOneBy({ id: Number(id) || 0 });
  if (!facility) throw new AppError("Facility not found", 404);
  return facility;
};

export const createFacility = async (data) => {
  const duplicate = await repo()
    .createQueryBuilder("f")
    .where("LOWER(f.name) = LOWER(:name)", { name: data.name })
    .getExists();
  if (duplicate) {
    const err = new AppError("A facility with this name already exists", 409);
    err.field = "name";
    throw err;
  }
  return repo().save({ ...fields(data), isActive: data.isActive ?? true });
};

export const updateFacility = async (id, data) => {
  const existing = await getFacility(id);
  await repo().update(existing.id, {
    ...fields(data),
    isActive: data.isActive ?? existing.isActive,
  });
  return getFacility(id);
};

// Hidden facilities stay on plans that already include them but can't be added to new ones
export const setFacilityActive = async (id, isActive) => {
  const existing = await getFacility(id);
  await repo().update(existing.id, { isActive });
};

/**
 * Seeds staff roles and the first Super Admin.
 * Safe to run more than once: existing rows are left alone.
 *
 *   npm run seed:local     (uses .env.local)
 *   npm run seed:dev       (uses .env.development)
 */
import { randomUUID } from "crypto";
import { AppDataSource, ensureDatabase } from "../../config/db.js";
import { normalizePhone } from "../../services/auth/auth.service.js";
import {
  ACCESS_LEVEL,
  CODE_PREFIX,
  FACILITY_CATEGORY,
  FACILITY_PRICING,
  ENV,
  PLAN_TYPE,
  ROLES,
  STAFF_ROLES,
  TRAINING_TYPE_CODE,
  USER_TYPE,
} from "../../config/constants.js";
import { hashPassword } from "../../config/jwt.js";
import { generateCode } from "../../utils/generators/memberCode.js";

const log = (msg) => console.log(`[seed] ${msg}`);

const seedRoles = async (manager) => {
  const repo = manager.getRepository("Role");
  for (const name of STAFF_ROLES) {
    const exists = await repo.findOne({ where: { name } });
    if (exists) {
      log(`role ${name} already exists`);
    } else {
      await repo.save({ name });
      log(`role ${name} created`);
    }
  }
};

// The 4 training services from the spec. Codes are fixed; admins can rename / reprice.
const TRAINING_TYPES = [
  { code: TRAINING_TYPE_CODE.SELF, name: "Self Training", sortOrder: 1, monthlyFee: 0, requiresTrainer: false, allowsTrainer: false,
    description: "Gym access only. Member trains on their own." },
  { code: TRAINING_TYPE_CODE.GENERAL, name: "General Trainer Assistance", sortOrder: 2, monthlyFee: 0, requiresTrainer: false, allowsTrainer: true,
    description: "Floor trainers help with form, machines and a basic routine." },
  { code: TRAINING_TYPE_CODE.PERSONAL, name: "Personal Training", sortOrder: 3, monthlyFee: 5000, requiresTrainer: true, allowsTrainer: true,
    description: "Dedicated trainer, personalised workout and diet plan." },
  { code: TRAINING_TYPE_CODE.GROUP, name: "Group Training", sortOrder: 4, monthlyFee: 1500, requiresTrainer: false, allowsTrainer: true,
    description: "Scheduled group sessions (HIIT, Zumba, functional)." },
];

// Sample facilities so plans have something to include. Edit in Admin -> Facilities.
const C = FACILITY_CATEGORY;
const HOURLY = FACILITY_PRICING.HOURLY;
const SAMPLE_FACILITIES = [
  { name: "Gym floor", category: C.FITNESS, sortOrder: 1, timings: "5 AM - 11 PM",
    description: "Free weights, machines and racks." },
  { name: "Cardio zone", category: C.FITNESS, sortOrder: 2, specs: [{ label: "Equipment", value: "12 treadmills, 8 bikes, 4 rowers" }] },
  { name: "Functional training area", category: C.FITNESS, sortOrder: 3, specs: [{ label: "Surface", value: "Turf track, 20 m" }] },
  { name: "Sauna", category: C.WELLNESS, sortOrder: 1, capacity: 6, timings: "7 AM - 10 PM" },
  { name: "Steam bath", category: C.WELLNESS, sortOrder: 2, capacity: 6, timings: "7 AM - 10 PM" },
  { name: "Swimming pool", category: C.AQUATIC, sortOrder: 1, capacity: 30, timings: "6 AM - 9 PM, closed Monday 2-4 PM",
    specs: [{ label: "Size", value: "25 m x 12 m" }, { label: "Depth", value: "3.5 - 6 ft" }, { label: "Water", value: "Temperature controlled" }] },
  { name: "Meditation room", category: C.MIND_BODY, sortOrder: 1, capacity: 15 },
  { name: "Yoga studio", category: C.MIND_BODY, sortOrder: 2, capacity: 25 },
  { name: "Badminton court", category: C.SPORTS, sortOrder: 1, pricingType: HOURLY, hourlyRate: 400, capacity: 4,
    specs: [{ label: "Courts", value: "2 synthetic courts" }] },
  { name: "Cricket turf", category: C.SPORTS, sortOrder: 2, pricingType: HOURLY, hourlyRate: 1200, capacity: 22,
    specs: [{ label: "Size", value: "100 ft x 60 ft box turf" }, { label: "Lights", value: "Floodlit for night games" }] },
  { name: "Locker room", category: C.AMENITY, sortOrder: 1 },
];

// Starter plans so onboarding works out of the box. Edit prices in Admin -> Membership Plans.
// `include` = facility name -> access note (null = no restriction)
const SAMPLE_PLANS = [
  { name: "Gym Basic - Monthly", planType: PLAN_TYPE.MONTHLY, durationDays: 30, price: 1500, accessLevel: ACCESS_LEVEL.BASIC,
    features: [],
    include: { "Gym floor": null, "Cardio zone": null, "Locker room": null } },
  { name: "Gym Basic - Quarterly", planType: PLAN_TYPE.QUARTERLY, durationDays: 90, price: 4000, accessLevel: ACCESS_LEVEL.BASIC,
    features: ["1 body composition check"],
    include: { "Gym floor": null, "Cardio zone": null, "Locker room": null } },
  { name: "Gym + Wellness - Half yearly", planType: PLAN_TYPE.HALF_YEARLY, durationDays: 180, price: 8500, accessLevel: ACCESS_LEVEL.STANDARD,
    features: ["Monthly body composition check", "3 free nutrition guidance sessions"],
    include: { "Gym floor": null, "Cardio zone": null, "Functional training area": null, "Sauna": "2 sessions a week",
      "Steam bath": "2 sessions a week", "Locker room": null } },
  { name: "Premium Club - Annual", planType: PLAN_TYPE.ANNUAL, durationDays: 365, price: 24000, accessLevel: ACCESS_LEVEL.PREMIUM,
    features: ["Diet consultation every quarter", "Monthly body composition check", "Guest pass: 2 per month"],
    include: { "Gym floor": null, "Cardio zone": null, "Functional training area": null, "Sauna": null, "Steam bath": null,
      "Swimming pool": "Unlimited", "Meditation room": null, "Yoga studio": null,
      "Badminton court": "4 free hours / month, then hourly rate", "Locker room": null } },
];

const seedFacilities = async (manager) => {
  const repo = manager.getRepository("Facility");
  if (await repo.count()) {
    log("facilities already exist - skipping samples");
    return;
  }
  await repo.save(SAMPLE_FACILITIES.map((f) => ({ pricingType: FACILITY_PRICING.INCLUDED, ...f })));
  log(`${SAMPLE_FACILITIES.length} sample facilities created (edit in Admin -> Facilities)`);
};

const seedTrainingTypes = async (manager) => {
  const repo = manager.getRepository("TrainingType");
  for (const type of TRAINING_TYPES) {
    if (await repo.findOneBy({ code: type.code })) {
      log(`training type ${type.code} already exists`);
    } else {
      await repo.save(type);
      log(`training type ${type.code} created`);
    }
  }
};

const seedPlans = async (manager) => {
  const repo = manager.getRepository("MembershipPlan");
  if (await repo.count()) {
    log("membership plans already exist - skipping samples");
    return;
  }
  const facilities = await manager.getRepository("Facility").find();
  const byName = new Map(facilities.map((f) => [f.name, f]));

  for (const { include, ...plan } of SAMPLE_PLANS) {
    const saved = await repo.save(plan);
    const links = Object.entries(include)
      .filter(([name]) => byName.has(name))
      .map(([name, accessNote]) => ({ plan: { id: saved.id }, facility: { id: byName.get(name).id }, accessNote }));
    if (links.length) await manager.getRepository("PlanFacility").save(links);
  }
  log(`${SAMPLE_PLANS.length} sample membership plans created with facilities (edit in Admin -> Membership Plans)`);
};

const seedSuperAdmin = async (manager) => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FIRST_NAME, ADMIN_LAST_NAME } = ENV.SEED;
  const ADMIN_PHONE = normalizePhone(ENV.SEED.ADMIN_PHONE);

  if (!ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
    log("SEED_ADMIN_EMAIL / SEED_ADMIN_PHONE / SEED_ADMIN_PASSWORD not set - skipping super admin");
    return;
  }

  const superRole = await manager.getRepository("Role").findOneOrFail({
    where: { name: ROLES.SUPER_ADMIN },
  });

  const alreadyHasSuperAdmin = await manager
    .getRepository("Management")
    .count({ where: { role: { id: superRole.id } } });
  if (alreadyHasSuperAdmin) {
    log("a Super Admin already exists - skipping");
    return;
  }

  const userRepo = manager.getRepository("User");
  const clash = await userRepo.findOne({
    where: [{ email: ADMIN_EMAIL.toLowerCase() }, { phone: ADMIN_PHONE }],
  });
  if (clash) {
    throw new Error(`A user with ${ADMIN_EMAIL} or ${ADMIN_PHONE} already exists but is not a Super Admin`);
  }

  const user = await userRepo.save({
    email: ADMIN_EMAIL.toLowerCase(),
    phone: ADMIN_PHONE,
    password: await hashPassword(ADMIN_PASSWORD),
    userType: USER_TYPE.MANAGEMENT,
  });

  const mgmtRepo = manager.getRepository("Management");
  const profile = await mgmtRepo.save({
    employeeCode: `TMP-${randomUUID()}`,
    firstName: ADMIN_FIRST_NAME,
    lastName: ADMIN_LAST_NAME,
    phone: ADMIN_PHONE,
    email: ADMIN_EMAIL.toLowerCase(),
    joiningDate: new Date(),
    user: { id: user.id },
    role: { id: superRole.id },
  });
  await mgmtRepo.update(profile.id, {
    employeeCode: generateCode(CODE_PREFIX.EMPLOYEE, profile.id),
  });

  log(`Super Admin created -> ${ADMIN_EMAIL} (change the password after first login)`);
};

const run = async () => {
  await ensureDatabase();
  await AppDataSource.initialize();
  try {
    await AppDataSource.transaction(async (manager) => {
      await seedRoles(manager);
      await seedTrainingTypes(manager);
      await seedFacilities(manager);
      await seedPlans(manager);
      await seedSuperAdmin(manager);
    });
    log("done");
  } finally {
    await AppDataSource.destroy();
  }
};

run().catch((err) => {
  console.error(`[seed] failed: ${err.message}`);
  process.exit(1);
});

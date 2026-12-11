import { Brackets } from "typeorm";
import { randomUUID } from "crypto";
import { AppDataSource } from "../../config/db.js";
import { CODE_PREFIX, ROLES, USER_TYPE, normalizeRole } from "../../config/constants.js";
import { AppError } from "../../utils/response/apiResponse.js";
import { generateCode } from "../../utils/generators/memberCode.js";
import { likeTerm, paged } from "../../utils/helpers/pagination.js";
import { roleLabel } from "../../utils/helpers/view.js";
import { logger } from "../../utils/logger/logger.js";
import {
  createAccount,
  resetToTempPassword,
  sendWelcome,
  setAccountActive,
  updateAccountContact,
} from "./account.service.js";

const staffRepo = (manager = AppDataSource.manager) => manager.getRepository("Management");
const fullName = (p) => [p.firstName, p.lastName].filter(Boolean).join(" ");

/**
 * Who may create / edit which role.
 * Super Admin: anyone. Admin: everyone except Super Admin and Admin.
 */
export const assignableRoles = (actorRole) => {
  if (actorRole === ROLES.SUPER_ADMIN) {
    return [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.TRAINER, ROLES.RECEPTIONIST];
  }
  if (actorRole === ROLES.ADMIN) return [ROLES.MANAGER, ROLES.TRAINER, ROLES.RECEPTIONIST];
  return [];
};

const assertCanManage = (actor, roleName) => {
  if (!assignableRoles(actor.role).includes(normalizeRole(roleName))) {
    throw new AppError(`You can't manage ${roleLabel(normalizeRole(roleName))} accounts`, 403);
  }
};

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
  joiningDate: data.joiningDate || null,
  salaryAmount: data.salaryAmount ?? null,
  salaryType: data.salaryType || null,
  specialization: data.specialization || null,
  experienceYears: data.experienceYears ?? null,
  certifications: data.certifications || null,
  bio: data.bio || null,
});

/**
 * Creates login + staff profile, emails the temporary password.
 * @returns {{ staff, welcome: { sent, tempPassword? } }}
 */
export const createStaff = async (data, actor) => {
  assertCanManage(actor, data.role);

  const { staff, tempPassword } = await AppDataSource.transaction(async (manager) => {
    const role = await manager.getRepository("Role").findOneBy({ name: data.role, isActive: true });
    if (!role) throw new AppError(`Role "${data.role}" does not exist. Run the seeder.`, 400);

    const { user, tempPassword: temp } = await createAccount(manager, {
      email: data.email,
      phone: data.phone,
      userType: USER_TYPE.MANAGEMENT,
    });

    const repo = staffRepo(manager);
    const saved = await repo.save({
      ...profileFields(data),
      employeeCode: `TMP-${randomUUID()}`,
      email: user.email,
      phone: user.phone,
      joiningDate: data.joiningDate || new Date(),
      user: { id: user.id },
      role: { id: role.id },
    });
    saved.employeeCode = generateCode(CODE_PREFIX.EMPLOYEE, saved.id);
    await repo.update(saved.id, { employeeCode: saved.employeeCode });

    return { staff: { ...saved, role }, tempPassword: temp };
  });

  const welcome = await sendWelcome({
    email: staff.email,
    name: staff.firstName,
    tempPassword,
    roleLabel: roleLabel(staff.role.name),
    code: staff.employeeCode,
  });
  logger.info("Staff created", { staffId: staff.id, role: staff.role.name, by: actor.id, emailSent: welcome.sent });

  // The temporary password is only handed back if the email didn't go out
  return { staff, welcome: welcome.sent ? { sent: true } : { sent: false, tempPassword } };
};

export const listStaff = async ({ q, role, status, page, limit, skip }) => {
  const qb = staffRepo()
    .createQueryBuilder("s")
    .leftJoinAndSelect("s.role", "role")
    .leftJoin("s.user", "u")
    .addSelect(["u.id", "u.lastLoginAt", "u.mustChangePassword"])
    .orderBy("s.createdAt", "DESC")
    .skip(skip)
    .take(limit);

  if (q) {
    qb.andWhere(
      new Brackets((w) => {
        w.where("CONCAT_WS(' ', s.firstName, s.lastName) ILIKE :q", { q: likeTerm(q) })
          .orWhere("s.email ILIKE :q")
          .orWhere("s.phone ILIKE :q")
          .orWhere("s.employeeCode ILIKE :q");
      }),
    );
  }
  if (role) qb.andWhere("role.name = :role", { role });
  if (status === "active") qb.andWhere("s.isActive = true");
  if (status === "inactive") qb.andWhere("s.isActive = false");

  const [items, total] = await qb.getManyAndCount();
  return paged(items, total, { page, limit });
};

export const getStaff = async (id) => {
  const staff = await staffRepo().findOne({
    where: { id: Number(id) || 0 },
    relations: { role: true, user: true },
  });
  if (!staff) throw new AppError("Staff member not found", 404);
  return staff;
};

// Active trainers for onboarding / assignment dropdowns
export const listTrainers = () =>
  staffRepo().find({
    where: { isActive: true, role: { name: ROLES.TRAINER } },
    relations: { role: true },
    order: { firstName: "ASC" },
  });

export const updateStaff = async (id, data, actor) => {
  const current = await getStaff(id);
  assertCanManage(actor, current.role.name);
  if (data.role && data.role !== current.role.name) assertCanManage(actor, data.role);

  // Nobody changes their own role (prevents locking yourself out / self-promotion)
  if (current.user.id === actor.id && data.role && data.role !== current.role.name) {
    throw new AppError("You can't change your own role", 403);
  }

  await AppDataSource.transaction(async (manager) => {
    const contact = await updateAccountContact(manager, current.user.id, {
      email: data.email,
      phone: data.phone,
    });

    let roleRef = {};
    if (data.role && data.role !== current.role.name) {
      const role = await manager.getRepository("Role").findOneBy({ name: data.role, isActive: true });
      if (!role) throw new AppError(`Role "${data.role}" does not exist`, 400);
      roleRef = { role: { id: role.id } };
    }

    await staffRepo(manager).save({
      id: current.id,
      ...profileFields(data),
      ...contact,
      ...roleRef,
    });
  });

  logger.info("Staff updated", { staffId: current.id, by: actor.id });
  return getStaff(id);
};

export const setStaffActive = async (id, isActive, actor) => {
  const staff = await getStaff(id);
  assertCanManage(actor, staff.role.name);
  if (staff.user.id === actor.id) throw new AppError("You can't deactivate your own account", 403);

  await AppDataSource.transaction(async (manager) => {
    await staffRepo(manager).update(staff.id, { isActive });
    await setAccountActive(manager, staff.user.id, isActive);
  });
  logger.info(`Staff ${isActive ? "activated" : "deactivated"}`, { staffId: staff.id, by: actor.id });
};

export const resetStaffPassword = async (id, actor) => {
  const staff = await getStaff(id);
  assertCanManage(actor, staff.role.name);
  const result = await resetToTempPassword(staff.user.id, {
    name: staff.firstName,
    roleLabel: roleLabel(staff.role.name),
  });
  logger.info("Staff password reset", { staffId: staff.id, by: actor.id, emailSent: result.sent });
  return result.sent ? { sent: true, email: result.email } : result;
};

export { fullName };

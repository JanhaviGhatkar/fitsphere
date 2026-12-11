import { MoreThanOrEqual } from "typeorm";
import { AppDataSource } from "../../config/db.js";
import { DB_TABLES_PREFIX, EXPIRY_WARNING_DAYS, ROLES } from "../../config/constants.js";
import { addDays, today } from "../../utils/helpers/date.js";
import { latestSubscriptions } from "../memberships/subscription.service.js";

const startOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
};

// Counts available today from the existing tables. Revenue, attendance and
// renewals get added here as those modules are built.
export const getAdminStats = async () => {
  const members = AppDataSource.getRepository("Member");
  const staff = AppDataSource.getRepository("Management");

  const [totalMembers, activeMembers, newThisMonth, totalStaff, trainers, recentMembers] =
    await Promise.all([
      members.count(),
      members.count({ where: { isActive: true } }),
      members.count({ where: { createdAt: MoreThanOrEqual(startOfMonth()) } }),
      staff.count({ where: { isActive: true } }),
      staff.count({ where: { isActive: true, role: { name: ROLES.TRAINER } } }),
      members.find({
        order: { createdAt: "DESC" },
        take: 6,
        select: {
          id: true,
          memberCode: true,
          firstName: true,
          lastName: true,
          phone: true,
          fitnessGoal: true,
          isActive: true,
          createdAt: true,
        },
      }),
    ]);

  // Membership numbers straight from the subscriptions table
  const now = today();
  const [membership] = await AppDataSource.query(
    `SELECT
       COUNT(DISTINCT member_id) FILTER (WHERE start_date <= $1 AND end_date >= $1)               AS "activeMemberships",
       COUNT(DISTINCT member_id) FILTER (WHERE start_date <= $1 AND end_date BETWEEN $1 AND $2)   AS "expiringSoon",
       COALESCE(SUM(total_amount) FILTER (WHERE created_at >= $3), 0)                             AS "salesThisMonth",
       COALESCE(SUM(total_amount) FILTER (WHERE created_at >= $3 AND payment_status = 'pending'), 0) AS "pendingThisMonth"
     FROM ${DB_TABLES_PREFIX}subscriptions
     WHERE status <> 'cancelled'`,
    [now, addDays(now, EXPIRY_WARNING_DAYS), startOfMonth()],
  );

  const subs = await latestSubscriptions(recentMembers.map((m) => m.id));

  return {
    totalMembers,
    activeMembers,
    newThisMonth,
    totalStaff,
    trainers,
    activeMemberships: Number(membership.activeMemberships),
    expiringSoon: Number(membership.expiringSoon),
    salesThisMonth: Number(membership.salesThisMonth),
    pendingThisMonth: Number(membership.pendingThisMonth),
    recentMembers: recentMembers.map((m) => ({ ...m, membership: subs.get(m.id) || null })),
  };
};

export const getMemberOverview = async (memberId) => {
  if (!memberId) throw new Error("getMemberOverview: memberId is required");
  const member = await AppDataSource.getRepository("Member").findOne({
    where: { id: memberId },
  });
  const progress = await AppDataSource.getRepository("MemberProgress").find({
    where: { member: { id: memberId } },
    order: { recordedAt: "DESC" },
    take: 2,
  });
  return { member, latest: progress[0] || null, previous: progress[1] || null };
};

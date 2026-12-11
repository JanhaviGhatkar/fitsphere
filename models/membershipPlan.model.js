import { EntitySchema } from "typeorm";
import { ACCESS_LEVEL, DB_TABLES_PREFIX, PLAN_TYPE } from "../config/constants.js";

// Gym membership products, e.g. "Gym Basic - Quarterly"
export const MembershipPlan = new EntitySchema({
  name: "MembershipPlan",
  tableName: `${DB_TABLES_PREFIX}membership_plans`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    name: {
      type: "varchar",
      length: 120,
      nullable: false,
    },
    planType: {
      name: "plan_type",
      type: "enum",
      enum: Object.values(PLAN_TYPE),
      nullable: false,
    },
    durationDays: {
      name: "duration_days",
      type: "int",
      nullable: false,
    },
    price: {
      type: "decimal",
      precision: 10,
      scale: 2,
      nullable: false,
    },
    accessLevel: {
      name: "access_level",
      type: "enum",
      enum: Object.values(ACCESS_LEVEL),
      default: ACCESS_LEVEL.BASIC,
    },
    // Extra benefits written by the admin, one per entry:
    // ["3 free nutrition consultations", "Free gym t-shirt"]
    // (Facilities like sauna / pool are linked separately in plan_facilities)
    features: {
      type: "simple-json",
      nullable: true,
    },
    description: {
      type: "text",
      nullable: true,
    },
    isActive: {
      name: "is_active",
      type: "boolean",
      default: true,
    },
    createdAt: {
      name: "created_at",
      type: "timestamp",
      createDate: true,
    },
    updatedAt: {
      name: "updated_at",
      type: "timestamp",
      updateDate: true,
    },
  },
  relations: {
    planFacilities: {
      target: "PlanFacility",
      type: "one-to-many",
      inverseSide: "plan",
    },
  },
});

import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX } from "../config/constants.js";

// Which facilities a plan includes, with the plan-specific access rule written by the admin,
// e.g. Swimming pool -> "Mornings 6-9 AM only", Badminton court -> "4 free hours / month".
export const PlanFacility = new EntitySchema({
  name: "PlanFacility",
  tableName: `${DB_TABLES_PREFIX}plan_facilities`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    accessNote: {
      name: "access_note",
      type: "varchar",
      length: 255,
      nullable: true,
    },
  },
  relations: {
    plan: {
      target: "MembershipPlan",
      type: "many-to-one",
      joinColumn: { name: "membership_plan_id" },
      nullable: false,
      onDelete: "CASCADE",
      inverseSide: "planFacilities",
    },
    facility: {
      target: "Facility",
      type: "many-to-one",
      joinColumn: { name: "facility_id" },
      nullable: false,
      onDelete: "CASCADE",
    },
  },
  uniques: [{ name: "uq_plan_facility", columns: ["plan", "facility"] }],
});

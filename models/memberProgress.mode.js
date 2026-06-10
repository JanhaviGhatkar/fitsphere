import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX } from "../config/constants.js";

export const MemberProgress = new EntitySchema({
  name: "MemberProgress",

  tableName: `${DB_TABLES_PREFIX}member_progress`,

  columns: {
    id: {
      primary: true,
      type: "int",
      generated: true,
    },

    weight: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: false,
    },

    height: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: false,
    },

    bmi: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    bodyFatPercentage: {
      name: "body_fat_percentage",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    muscleMassPercentage: {
      name: "muscle_mass_percentage",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    chest: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    waist: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    hips: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    leftBicep: {
      name: "left_bicep",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    rightBicep: {
      name: "right_bicep",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    leftThigh: {
      name: "left_thigh",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    rightThigh: {
      name: "right_thigh",
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: true,
    },

    notes: {
      type: "text",
      nullable: true,
    },

    recordedAt: {
      name: "recorded_at",
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
    },

    createdAt: {
      name: "created_at",
      type: "timestamp",
      default: () => "CURRENT_TIMESTAMP",
    },

    updatedAt: {
      name: "updated_at",
      type: "timestamp",
      updateDate: true,
    },

    deletedAt: {
      name: "deleted_at",
      type: "timestamp",
      nullable: true,
    },
  },

  relations: {
    member: {
      target: "Member",
      type: "many-to-one",

      joinColumn: {
        name: "member_id",
      },

      nullable: false,
    },
  },
});

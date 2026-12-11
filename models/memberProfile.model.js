import { EntitySchema } from "typeorm";
import {
  ACTIVITY_LEVEL,
  DB_TABLES_PREFIX,
  FITNESS_LEVEL,
  GENDER,
} from "../config/constants.js";

export const Member = new EntitySchema({
  name: "Member",

  tableName: `${DB_TABLES_PREFIX}members`,

  columns: {
    id: {
      primary: true,
      type: "int",
      generated: true,
    },

    memberCode: {
      name: "member_code",
      type: "varchar",
      length: 50,
      unique: true,
      nullable: false,
    },

    firstName: {
      name: "first_name",
      type: "varchar",
      length: 100,
    },

    lastName: {
      name: "last_name",
      type: "varchar",
      length: 100,
      nullable: true,
    },

    gender: {
      type: "enum",
      enum: Object.values(GENDER),
      nullable: true,
    },

    dob: {
      type: "date",
      nullable: true,
    },

    phone: {
      type: "varchar",
      length: 20,
    },

    email: {
      type: "varchar",
      length: 255,
    },

    addressLine1: {
      name: "address_line_1",
      type: "varchar",
      length: 255,
      nullable: true,
    },

    addressLine2: {
      name: "address_line_2",
      type: "varchar",
      length: 255,
      nullable: true,
    },

    city: {
      type: "varchar",
      length: 100,
      nullable: true,
    },

    state: {
      type: "varchar",
      length: 100,
      nullable: true,
    },

    country: {
      type: "varchar",
      length: 100,
      nullable: true,
    },

    pincode: {
      type: "varchar",
      length: 20,
      nullable: true,
    },

    joiningDate: {
      name: "joining_date",
      type: "date",
      nullable: true,
    },

    fitnessGoal: {
      name: "fitness_goal",
      type: "varchar",
      length: 255,
      nullable: true,
    },

    emergencyContactName: {
      name: "emergency_contact_name",
      type: "varchar",
      length: 100,
      nullable: true,
    },

    emergencyContactPhone: {
      name: "emergency_contact_phone",
      type: "varchar",
      length: 20,
      nullable: true,
    },

    activityLevel: {
      name: "activity_level",
      type: "enum",
      enum: Object.values(ACTIVITY_LEVEL),
      nullable: true,
    },

    fitnessLevel: {
      name: "fitness_level",
      type: "enum",
      enum: Object.values(FITNESS_LEVEL),
      nullable: true,
    },

    // Free text: injuries, conditions, medication the trainer must know about
    medicalConditions: {
      name: "medical_conditions",
      type: "text",
      nullable: true,
    },

    profileImage: {
      name: "profile_image",
      type: "varchar",
      length: 500,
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
    user: {
      target: "User",
      type: "one-to-one",
      joinColumn: {
        name: "user_id",
      },
      nullable: false,
    },
    // Staff member who onboarded this member
    onboardedBy: {
      target: "Management",
      type: "many-to-one",
      joinColumn: { name: "onboarded_by" },
      nullable: true,
    },
    subscriptions: {
      target: "Subscription",
      type: "one-to-many",
      inverseSide: "member",
    },
  },
});

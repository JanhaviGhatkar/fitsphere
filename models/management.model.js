import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX, GENDER, SALARY_TYPE } from "../config/constants.js";

export const Management = new EntitySchema({
  name: "Management",
  tableName: `${DB_TABLES_PREFIX}managements`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    employeeCode: {
      name: "employee_code",
      type: "varchar",
      length: 50,
      unique: true,
      nullable: false,
    },
    firstName: {
      name: "first_name",
      type: "varchar",
      length: 100,
      nullable: false,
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
      nullable: false,
    },

    email: {
      type: "varchar",
      length: 255,
      nullable: false,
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

    salaryAmount: {
      name: "salary_amount",
      type: "decimal",
      precision: 12,
      scale: 2,
      nullable: true,
    },

    salaryType: {
      name: "salary_type",
      type: "enum",
      enum: Object.values(SALARY_TYPE),
      nullable: true,
    },

    // Trainer details (left empty for non-trainers)
    specialization: {
      type: "varchar",
      length: 255,
      nullable: true,
    },

    experienceYears: {
      name: "experience_years",
      type: "int",
      nullable: true,
    },

    certifications: {
      type: "text",
      nullable: true,
    },

    bio: {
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

    role: {
      target: "Role",
      type: "many-to-one",
      joinColumn: {
        name: "role_id",
      },
      nullable: false,
    },
  },
});

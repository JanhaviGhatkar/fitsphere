import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX, USER_TYPE } from "../config/constants.js";

export const User = new EntitySchema({
  name: "User",
  tableName: `${DB_TABLES_PREFIX}users`,

  columns: {
    id: {
      primary: true,
      type: "int",
      generated: true,
    },

    email: {
      type: "varchar",
      length: 255,
      unique: true,
      nullable: false,
    },

    phone: {
      type: "varchar",
      length: 20,
      unique: true,
      nullable: false,
    },

    password: {
      type: "varchar",
      length: 255,
      nullable: false,
      select: false, // never returned unless explicitly selected
    },

    userType: {
      name: "user_type",
      type: "enum",
      enum: Object.values(USER_TYPE),
      nullable: false,
    },

    // true for accounts created with a temporary password
    mustChangePassword: {
      name: "must_change_password",
      type: "boolean",
      default: false,
    },

    passwordChangedAt: {
      name: "password_changed_at",
      type: "timestamp",
      nullable: true,
    },

    lastLoginAt: {
      name: "last_login_at",
      type: "timestamp",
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
    management: {
      target: "Management",
      type: "one-to-one",
      inverseSide: "user",
    },

    member: {
      target: "Member",
      type: "one-to-one",
      inverseSide: "user",
    },
  },
});

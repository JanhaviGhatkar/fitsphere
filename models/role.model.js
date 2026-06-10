import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX } from "../config/constants.js";

export const Role = new EntitySchema({
  name: "Role",
  tableName: `${DB_TABLES_PREFIX}roles`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    name: {
      type: "varchar",
      length: 50,
      unique: true,
      nullable: false,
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
    users: {
      target: "Management",
      type: "one-to-many",
      inverseSide: "role",
    },
  },
});

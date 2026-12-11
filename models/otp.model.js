import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX, OTP_CHANNEL, OTP_PURPOSE } from "../config/constants.js";

// One-time passwords. Only a hash of the code is stored, never the code itself.
export const Otp = new EntitySchema({
  name: "Otp",
  tableName: `${DB_TABLES_PREFIX}otps`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    purpose: {
      type: "enum",
      enum: Object.values(OTP_PURPOSE),
      nullable: false,
    },
    channel: {
      type: "enum",
      enum: Object.values(OTP_CHANNEL),
      nullable: false,
    },
    codeHash: {
      name: "code_hash",
      type: "varchar",
      length: 128,
      nullable: false,
      select: false,
    },
    attempts: {
      type: "int",
      default: 0,
    },
    expiresAt: {
      name: "expires_at",
      type: "timestamptz",
      nullable: false,
    },
    consumedAt: {
      name: "consumed_at",
      type: "timestamptz",
      nullable: true,
    },
    requestIp: {
      name: "request_ip",
      type: "varchar",
      length: 64,
      nullable: true,
    },
    createdAt: {
      name: "created_at",
      type: "timestamptz",
      createDate: true,
    },
  },
  relations: {
    user: {
      target: "User",
      type: "many-to-one",
      joinColumn: { name: "user_id" },
      nullable: false,
      onDelete: "CASCADE",
    },
  },
  indices: [
    { name: "idx_otps_user_purpose_created", columns: ["user", "purpose", "createdAt"] },
  ],
});

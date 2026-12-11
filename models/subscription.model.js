import { EntitySchema } from "typeorm";
import {
  DB_TABLES_PREFIX,
  PAYMENT_STATUS,
  SUBSCRIPTION_STATUS,
} from "../config/constants.js";

// A member's membership period (spec: CLIENT_SUBSCRIPTIONS).
// Prices are copied in at purchase time so later price changes don't rewrite history.
export const Subscription = new EntitySchema({
  name: "Subscription",
  tableName: `${DB_TABLES_PREFIX}subscriptions`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    startDate: {
      name: "start_date",
      type: "date",
      nullable: false,
    },
    endDate: {
      name: "end_date",
      type: "date",
      nullable: false,
    },
    // Only "cancelled" is set by hand; active / upcoming / expired come from the dates
    status: {
      type: "enum",
      enum: Object.values(SUBSCRIPTION_STATUS),
      default: SUBSCRIPTION_STATUS.ACTIVE,
    },
    planPrice: {
      name: "plan_price",
      type: "decimal",
      precision: 10,
      scale: 2,
      nullable: false,
    },
    trainingFee: {
      name: "training_fee",
      type: "decimal",
      precision: 10,
      scale: 2,
      default: 0,
    },
    discount: {
      type: "decimal",
      precision: 10,
      scale: 2,
      default: 0,
    },
    totalAmount: {
      name: "total_amount",
      type: "decimal",
      precision: 10,
      scale: 2,
      nullable: false,
    },
    // Replaced by real payment records when the payments module is built
    paymentStatus: {
      name: "payment_status",
      type: "enum",
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
    },
    notes: {
      type: "text",
      nullable: true,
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
    member: {
      target: "Member",
      type: "many-to-one",
      joinColumn: { name: "member_id" },
      nullable: false,
      onDelete: "CASCADE",
    },
    plan: {
      target: "MembershipPlan",
      type: "many-to-one",
      joinColumn: { name: "membership_plan_id" },
      nullable: false,
    },
    trainingType: {
      target: "TrainingType",
      type: "many-to-one",
      joinColumn: { name: "training_type_id" },
      nullable: false,
    },
    personalTrainer: {
      target: "Management",
      type: "many-to-one",
      joinColumn: { name: "personal_trainer_id" },
      nullable: true,
    },
    createdBy: {
      target: "Management",
      type: "many-to-one",
      joinColumn: { name: "created_by" },
      nullable: true,
    },
  },
  indices: [{ name: "idx_subscriptions_member_dates", columns: ["member", "startDate", "endDate"] }],
});

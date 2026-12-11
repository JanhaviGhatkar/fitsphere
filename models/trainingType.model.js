import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX, TRAINING_TYPE_CODE } from "../config/constants.js";

// Optional training service added on top of a membership:
// Self Training, General Assistance, Personal Training, Group Training
export const TrainingType = new EntitySchema({
  name: "TrainingType",
  tableName: `${DB_TABLES_PREFIX}training_types`,
  columns: {
    id: {
      type: "int",
      primary: true,
      generated: true,
    },
    // Fixed identifier used by the code; never shown or edited
    code: {
      type: "enum",
      enum: Object.values(TRAINING_TYPE_CODE),
      unique: true,
      nullable: false,
    },
    name: {
      type: "varchar",
      length: 100,
      nullable: false,
    },
    description: {
      type: "text",
      nullable: true,
    },
    // Add-on fee per month on top of the plan price (0 = included)
    monthlyFee: {
      name: "monthly_fee",
      type: "decimal",
      precision: 10,
      scale: 2,
      default: 0,
    },
    // true = a trainer must be picked during onboarding (Personal Training)
    requiresTrainer: {
      name: "requires_trainer",
      type: "boolean",
      default: false,
    },
    // true = a trainer may be picked (General / Group)
    allowsTrainer: {
      name: "allows_trainer",
      type: "boolean",
      default: false,
    },
    sortOrder: {
      name: "sort_order",
      type: "int",
      default: 0,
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
});

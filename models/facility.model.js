import { EntitySchema } from "typeorm";
import { DB_TABLES_PREFIX, FACILITY_CATEGORY, FACILITY_PRICING } from "../config/constants.js";

// What the gym / sports complex has: Gym floor, Sauna, Swimming pool, Badminton court...
// Plans pick from this list (see planFacility.model.js).
export const Facility = new EntitySchema({
  name: "Facility",
  tableName: `${DB_TABLES_PREFIX}facilities`,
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
    category: {
      type: "enum",
      enum: Object.values(FACILITY_CATEGORY),
      default: FACILITY_CATEGORY.FITNESS,
    },
    description: {
      type: "text",
      nullable: true,
    },
    // Free details as label/value pairs, e.g.
    // [{ label: "Size", value: "25 m x 12 m" }, { label: "Depth", value: "3.5 - 6 ft" }]
    specs: {
      type: "simple-json",
      nullable: true,
    },
    pricingType: {
      name: "pricing_type",
      type: "enum",
      enum: Object.values(FACILITY_PRICING),
      default: FACILITY_PRICING.INCLUDED,
    },
    // Only for hourly facilities (badminton court, cricket turf)
    hourlyRate: {
      name: "hourly_rate",
      type: "decimal",
      precision: 10,
      scale: 2,
      nullable: true,
    },
    // People at a time, e.g. 4 for a badminton court, 20 for the pool
    capacity: {
      type: "int",
      nullable: true,
    },
    // Free text, e.g. "6 AM - 10 PM, closed Monday 2-4 PM for cleaning"
    timings: {
      type: "varchar",
      length: 255,
      nullable: true,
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

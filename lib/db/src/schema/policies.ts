import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";

export const policiesTable = pgTable("policies", {
  id: serial("id").primaryKey(),
  policyNumber: text("policy_number").notNull().unique(),
  customerId: text("customer_id").notNull(),
  lineOfBusiness: text("line_of_business").notNull().default("Auto"),
  effectiveDate: text("effective_date").notNull(),
  expiryDate: text("expiry_date").notNull(),
  premiumAmount: numeric("premium_amount").notNull().default("0"),
  deductible: numeric("deductible").notNull().default("0"),
  status: text("status").notNull().default("Draft"),
  vehicleMake: text("vehicle_make"),
  vehicleModel: text("vehicle_model"),
  vehicleYear: integer("vehicle_year"),
  vehicleVin: text("vehicle_vin"),
  coverageType: text("coverage_type"),
  coverageLimit: numeric("coverage_limit"),
  underwritingNotes: text("underwriting_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Policy = typeof policiesTable.$inferSelect;
export type InsertPolicy = typeof policiesTable.$inferInsert;

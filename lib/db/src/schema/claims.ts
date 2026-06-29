import {
  pgTable,
  serial,
  text,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";

export const claimsTable = pgTable("claims", {
  id: serial("id").primaryKey(),
  claimNumber: text("claim_number").notNull().unique(),
  policyNumber: text("policy_number").notNull(),
  customerId: text("customer_id").notNull(),
  incidentDate: text("incident_date").notNull(),
  reportedDate: text("reported_date").notNull(),
  lossType: text("loss_type").notNull(),
  lossDescription: text("loss_description"),
  claimAmount: numeric("claim_amount").notNull().default("0"),
  reserveAmount: numeric("reserve_amount").notNull().default("0"),
  paidAmount: numeric("paid_amount").notNull().default("0"),
  adjuster: text("adjuster"),
  status: text("status").notNull().default("New"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const claimNotesTable = pgTable("claim_notes", {
  id: serial("id").primaryKey(),
  claimNumber: text("claim_number").notNull(),
  author: text("author").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const claimDocumentsTable = pgTable("claim_documents", {
  id: serial("id").primaryKey(),
  claimNumber: text("claim_number").notNull(),
  name: text("name").notNull(),
  docType: text("doc_type").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export type Claim = typeof claimsTable.$inferSelect;
export type InsertClaim = typeof claimsTable.$inferInsert;
export type ClaimNote = typeof claimNotesTable.$inferSelect;
export type ClaimDocument = typeof claimDocumentsTable.$inferSelect;

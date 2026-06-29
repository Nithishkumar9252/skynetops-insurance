import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const adjustersTable = pgTable("adjusters", {
  id: serial("id").primaryKey(),
  adjusterId: text("adjuster_id").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  region: text("region").notNull(),
});

export type Adjuster = typeof adjustersTable.$inferSelect;
export type InsertAdjuster = typeof adjustersTable.$inferInsert;

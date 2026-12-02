import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const reportsTable = pgTable("reports", {
  id: text("id").primaryKey(),
  placeId: text("place_id").notNull(),
  placeName: text("place_name").notNull(),
  barrier: text("barrier").notNull(),
  category: text("category").notNull(),
  affectedGroups: text("affected_groups").array().notNull(),
  status: text("status").notNull().default("Submitted"),
  severity: text("severity").notNull().default("High"),
  confidence: integer("confidence").notNull().default(72),
  description: text("description").notNull(),
  reporterName: text("reporter_name"),
  photoUrls: text("photo_urls").array().notNull().default([]),
  aiAssessment: text("ai_assessment"),
  recommendation: text("recommendation"),
  verificationCount: integer("verification_count").notNull().default(0),
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({
  createdAt: true,
});
export type InsertReport = z.infer<typeof insertReportSchema>;
export type ReportRecord = typeof reportsTable.$inferSelect;
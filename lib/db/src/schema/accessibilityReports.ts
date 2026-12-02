import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const accessCheckSchema = z.enum([
  "accessible",
  "partial",
  "inaccessible",
  "not-applicable",
]);
export const accessibilityDimensionSchema = z.enum([
  "mobility",
  "visual",
  "hearing",
  "cognitive",
  "communication",
]);
export const accessibilityChecklistSchema = z.object({
  mobility: z.array(accessCheckSchema).length(3),
  visual: z.array(accessCheckSchema).length(3),
  hearing: z.array(accessCheckSchema).length(3),
  cognitive: z.array(accessCheckSchema).length(3),
  communication: z.array(accessCheckSchema).length(3),
});

export type AccessCheck = z.infer<typeof accessCheckSchema>;
export type AccessibilityChecklist = z.infer<typeof accessibilityChecklistSchema>;
export type AccessibilityDimension = z.infer<typeof accessibilityDimensionSchema>;
export type AccessibilityReportScores = Record<AccessibilityDimension, number>;

export const accessibilityReportsTable = pgTable("accessibility_reports", {
  id: text("id").primaryKey(),
  placeId: text("place_id").notNull(),
  placeName: text("place_name").notNull(),
  checklist: jsonb("checklist").$type<AccessibilityChecklist>().notNull(),
  scores: jsonb("scores").$type<AccessibilityReportScores>().notNull(),
  description: text("description").notNull(),
  reporterName: text("reporter_name"),
  status: text("status").notNull().default("Submitted"),
  photoUrls: text("photo_urls").array().notNull().default([]),
  verificationCount: integer("verification_count").notNull().default(0),
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAccessibilityReportSchema = createInsertSchema(
  accessibilityReportsTable,
).omit({ createdAt: true });
export type InsertAccessibilityReport = z.infer<typeof insertAccessibilityReportSchema>;
export type AccessibilityReportRecord = typeof accessibilityReportsTable.$inferSelect;

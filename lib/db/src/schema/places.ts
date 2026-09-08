import {
  boolean,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const placesTable = pgTable("places", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  address: text("address").notNull(),
  locality: text("locality").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  status: text("status").notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 7 }).notNull(),
  scores: jsonb("scores").notNull(),
  features: text("features").array().notNull().default([]),
  observations: jsonb("observations").notNull().default([]),
  recommendation: text("recommendation"),
  verificationLabel: text("verification_label").notNull(),
  lastVerified: timestamp("last_verified", { withTimezone: true }).notNull(),
  demo: boolean("demo").notNull().default(true),
});

export const insertPlaceSchema = createInsertSchema(placesTable);
export type InsertPlace = z.infer<typeof insertPlaceSchema>;
export type PlaceRecord = typeof placesTable.$inferSelect;
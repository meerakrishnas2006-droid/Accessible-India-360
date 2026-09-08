import { pgTable, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const knowledgeArticlesTable = pgTable("knowledge_articles", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  category: text("category").notNull(),
  source: text("source").notNull(),
});

export const insertKnowledgeArticleSchema = createInsertSchema(
  knowledgeArticlesTable,
);
export type InsertKnowledgeArticle = z.infer<
  typeof insertKnowledgeArticleSchema
>;
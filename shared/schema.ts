import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const searches = pgTable("searches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessType: text("business_type").notNull(),
  location: text("location").notNull(),
  radius: integer("radius").notNull().default(25),
  maxResults: integer("max_results").notNull().default(100),
  includeEmails: integer("include_emails").notNull().default(1),
  includePhones: integer("include_phones").notNull().default(1),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed, failed
  progress: jsonb("progress").$type<{
    businessesFound: number;
    websitesAnalyzed: number;
    contactsExtracted: number;
    qualifiedLeads: number;
  }>().default({ businessesFound: 0, websitesAnalyzed: 0, contactsExtracted: 0, qualifiedLeads: 0 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const businesses = pgTable("businesses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  searchId: varchar("search_id").notNull().references(() => searches.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  website: text("website"),
  category: text("category").notNull(), // generic_poor, needs_optimization, good_quality
  email: text("email"),
  phone: text("phone"),
  location: text("location").notNull(),
  rating: text("rating"),
  reviewCount: integer("review_count"),
  analysisResults: jsonb("analysis_results").$type<{
    hasGenericTemplate?: boolean;
    isMobileResponsive?: boolean;
    hasSEOIssues?: boolean;
    loadTime?: number;
    missingElements?: string[];
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSearchSchema = createInsertSchema(searches).omit({
  id: true,
  status: true,
  progress: true,
  createdAt: true,
  completedAt: true,
});

export const insertBusinessSchema = createInsertSchema(businesses).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Search = typeof searches.$inferSelect;
export type InsertSearch = z.infer<typeof insertSearchSchema>;
export type Business = typeof businesses.$inferSelect;
export type InsertBusiness = z.infer<typeof insertBusinessSchema>;

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

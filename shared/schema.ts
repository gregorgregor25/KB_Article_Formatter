import { sql } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// KB Article transformation schema
export const transformArticleSchema = z.object({
  roughNotes: z.string().min(1, "Notes cannot be empty"),
});

export type TransformArticleRequest = z.infer<typeof transformArticleSchema>;

export interface TransformArticleResponse {
  htmlContent: string;
  success: boolean;
  error?: string;
}

export interface HealthCheckResponse {
  status: string;
  services: {
    openai: {
      configured: boolean;
      message: string;
    };
  };
  timestamp: string;
}
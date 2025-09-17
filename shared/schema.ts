import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  provider: varchar("provider").notNull(), // 'openai' or 'claude'
  keyName: text("key_name").notNull(), // descriptive name for the key
  encryptedKey: text("encrypted_key").notNull(), // encrypted API key
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastUsed: timestamp("last_used"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertApiKeySchema = createInsertSchema(apiKeys).pick({
  provider: true,
  keyName: true,
}).extend({
  apiKey: z.string().min(1, "API key is required"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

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
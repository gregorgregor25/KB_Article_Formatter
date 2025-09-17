import { type User, type InsertUser, type ApiKey, type InsertApiKey, users, apiKeys } from "@shared/schema";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

// Create database connection
const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

// Setup PostgreSQL session store
const PostgresSessionStore = connectPg(session);

// Interfaces for API key management and user management 
export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser & { isAdmin?: boolean }): Promise<User>;
  
  // API key management
  getApiKeys(userId: string): Promise<ApiKey[]>;
  getActiveApiKey(provider: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey & { createdBy: string }): Promise<ApiKey>;
  updateApiKey(id: string, updates: Partial<Pick<ApiKey, 'isActive' | 'lastUsed'>>): Promise<void>;
  deleteApiKey(id: string): Promise<void>;
  
  // Session store for authentication (from blueprint javascript_auth_all_persistance)
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    // Setup session store from blueprint javascript_auth_all_persistance
    this.sessionStore = new PostgresSessionStore({ 
      conString: process.env.DATABASE_URL!,
      createTableIfMissing: true 
    });
  }

  // User management methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser & { isAdmin?: boolean }): Promise<User> {
    const userData = {
      ...insertUser,
      isAdmin: insertUser.isAdmin || false,
    };
    
    const result = await db.insert(users).values(userData).returning();
    return result[0];
  }

  // API key management methods
  async getApiKeys(userId: string): Promise<ApiKey[]> {
    return await db.select().from(apiKeys).where(eq(apiKeys.createdBy, userId));
  }

  async getActiveApiKey(provider: string): Promise<ApiKey | undefined> {
    const result = await db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.provider, provider), eq(apiKeys.isActive, true)))
      .limit(1);
    return result[0];
  }

  async createApiKey(apiKey: InsertApiKey & { createdBy: string }): Promise<ApiKey> {
    const result = await db.insert(apiKeys).values(apiKey).returning();
    return result[0];
  }

  async updateApiKey(id: string, updates: Partial<Pick<ApiKey, 'isActive' | 'lastUsed'>>): Promise<void> {
    await db.update(apiKeys).set(updates).where(eq(apiKeys.id, id));
  }

  async deleteApiKey(id: string): Promise<void> {
    await db.delete(apiKeys).where(eq(apiKeys.id, id));
  }
}

export const storage = new DatabaseStorage();

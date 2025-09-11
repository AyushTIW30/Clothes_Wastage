import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const calculations = pgTable("calculations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clothName: text("cloth_name").notNull(),
  clothColor: text("cloth_color").notNull(),
  totalMaterial: real("total_material").notNull(),
  doorLength: real("door_length").notNull(),
  windowLength: real("window_length").notNull(),
  selectedCombination: text("selected_combination").notNull(),
  doors: integer("doors").notNull(),
  windows: integer("windows").notNull(),
  wastage: real("wastage").notNull(),
  efficiency: real("efficiency").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCalculationSchema = createInsertSchema(calculations).omit({
  id: true,
  createdAt: true,
});

export const calculationInputSchema = z.object({
  clothName: z.string().min(1, "Cloth name is required"),
  clothColor: z.string().min(1, "Cloth color is required"),
  totalMaterial: z.number().min(0.01, "Total material must be greater than 0"),
  doorLength: z.number().min(0.01, "Door length must be greater than 0"),
  windowLength: z.number().min(0.01, "Window length must be greater than 0"),
});

export const combinationResultSchema = z.object({
  type: z.string(),
  doors: z.number(),
  windows: z.number(),
  wastage: z.number(),
});

export const calculationResultsSchema = z.object({
  only_doors: combinationResultSchema,
  only_windows: combinationResultSchema,
  combo: combinationResultSchema,
});

export const saveCalculationSchema = z.object({
  clothName: z.string(),
  clothColor: z.string(),
  totalMaterial: z.number(),
  doorLength: z.number(),
  windowLength: z.number(),
  selectedCombination: z.enum(["only_doors", "only_windows", "combo"]),
  doors: z.number(),
  windows: z.number(),
  wastage: z.number(),
  efficiency: z.number(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCalculation = z.infer<typeof insertCalculationSchema>;
export type Calculation = typeof calculations.$inferSelect;
export type CalculationInput = z.infer<typeof calculationInputSchema>;
export type CombinationResult = z.infer<typeof combinationResultSchema>;
export type CalculationResults = z.infer<typeof calculationResultsSchema>;
export type SaveCalculation = z.infer<typeof saveCalculationSchema>;

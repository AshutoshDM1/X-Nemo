import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";

export type AdditionalIncomeSource = {
  source: string;
  amount: number;
};

export type MonthlyExpensesMap = {
  housing?: number;
  groceries?: number;
  transportation?: number;
  utilities?: number;
  shopping?: number;
  entertainment?: number;
  subscriptions?: number;
  healthcare?: number;
  other?: number;
};

export const financialProfiles = pgTable("financial_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  ageRange: text("age_range"),
  employmentStatus: text("employment_status"),
  occupation: text("occupation"),
  currency: text("currency").notNull().default("USD"),
  monthlyIncome: doublePrecision("monthly_income").notNull().default(0),
  primaryIncomeSource: text("primary_income_source"),
  additionalIncomeSources: jsonb("additional_income_sources")
    .$type<AdditionalIncomeSource[]>()
    .notNull()
    .default([]),
  payFrequency: text("pay_frequency").notNull().default("monthly"),
  monthlyExpenses: jsonb("monthly_expenses").$type<MonthlyExpensesMap>().notNull().default({}),
  currentSavings: doublePrecision("current_savings").notNull().default(0),
  existingDebt: doublePrecision("existing_debt").notNull().default(0),
  monthlyDebtRepayment: doublePrecision("monthly_debt_repayment").notNull().default(0),
  otherCommitments: doublePrecision("other_commitments").notNull().default(0),
  financialGoals: jsonb("financial_goals").$type<string[]>().notNull().default([]),
  financialChallenges: jsonb("financial_challenges").$type<string[]>().notNull().default([]),
  resolvedFields: jsonb("resolved_fields").$type<Record<string, boolean>>().notNull().default({}),
  onboardingStep: integer("onboarding_step").notNull().default(1),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const incomes = pgTable("incomes", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  amount: doublePrecision("amount").notNull(),
  frequency: text("frequency").notNull().default("monthly"),
  isEstimated: boolean("is_estimated").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").$type<"income" | "expense">().notNull(),
  amount: doublePrecision("amount").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  date: timestamp("date", { withTimezone: true }).defaultNow().notNull(),
  isEstimated: boolean("is_estimated").notNull().default(false),
  source: text("source").$type<"manual" | "statement" | "onboarding">().notNull().default("manual"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const budgets = pgTable("budgets", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  monthlyLimit: doublePrecision("monthly_limit").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const savingsGoals = pgTable("savings_goals", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  targetAmount: doublePrecision("target_amount").notNull(),
  currentAmount: doublePrecision("current_amount").notNull().default(0),
  targetDate: timestamp("target_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type FinancialProfile = typeof financialProfiles.$inferSelect;
export type NewFinancialProfile = typeof financialProfiles.$inferInsert;
export type Income = typeof incomes.$inferSelect;
export type NewIncome = typeof incomes.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type NewSavingsGoal = typeof savingsGoals.$inferInsert;

export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  budgetReminders: boolean("budget_reminders").notNull().default(true),
  goalReminders: boolean("goal_reminders").notNull().default(true),
  spendingAlerts: boolean("spending_alerts").notNull().default(true),
  monthlySummary: boolean("monthly_summary").notNull().default(true),
  aiTipsEnabled: boolean("ai_tips_enabled").notNull().default(true),
  currency: text("currency").notNull().default("USD"),
  expoPushToken: text("expo_push_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type UserPreference = typeof userPreferences.$inferSelect;
export type NewUserPreference = typeof userPreferences.$inferInsert;

export type NotificationType =
  | "budget_alert"
  | "cashflow_warning"
  | "large_expense"
  | "goal_milestone"
  | "statement_imported"
  | "system";

export type NotificationTone = "warning" | "positive" | "info";

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").$type<NotificationType>().notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  tone: text("tone").$type<NotificationTone>().notNull().default("info"),
  route: text("route"),
  dedupeKey: text("dedupe_key"),
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

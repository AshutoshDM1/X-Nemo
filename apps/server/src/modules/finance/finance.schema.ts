import { z } from "zod";

const additionalIncomeSourceSchema = z.object({
  source: z.string().trim().min(1).max(100),
  amount: z.number().min(0),
});

const monthlyExpensesSchema = z
  .object({
    housing: z.number().min(0).optional(),
    groceries: z.number().min(0).optional(),
    transportation: z.number().min(0).optional(),
    utilities: z.number().min(0).optional(),
    shopping: z.number().min(0).optional(),
    entertainment: z.number().min(0).optional(),
    subscriptions: z.number().min(0).optional(),
    healthcare: z.number().min(0).optional(),
    other: z.number().min(0).optional(),
  })
  .partial();

const financialProfileFieldsSchema = z.object({
  ageRange: z.string().trim().max(40).nullable().optional(),
  employmentStatus: z.string().trim().max(60).nullable().optional(),
  occupation: z.string().trim().max(100).nullable().optional(),
  currency: z.string().trim().min(3).max(8).optional(),
  monthlyIncome: z.number().min(0).optional(),
  primaryIncomeSource: z.string().trim().max(100).nullable().optional(),
  additionalIncomeSources: z.array(additionalIncomeSourceSchema).max(20).optional(),
  payFrequency: z.string().trim().max(40).optional(),
  monthlyExpenses: monthlyExpensesSchema.optional(),
  currentSavings: z.number().min(0).optional(),
  existingDebt: z.number().min(0).optional(),
  monthlyDebtRepayment: z.number().min(0).optional(),
  otherCommitments: z.number().min(0).optional(),
  financialGoals: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  financialChallenges: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  resolvedFields: z.record(z.string(), z.boolean()).optional(),
});

export const updateOnboardingSchema = financialProfileFieldsSchema.extend({
  onboardingStep: z.number().int().min(1).max(5).optional(),
});

export const completeOnboardingSchema = financialProfileFieldsSchema.extend({
  overallMonthlyBudget: z.number().positive().optional(),
  initialSavingsGoal: z
    .object({
      title: z.string().trim().min(1).max(120),
      targetAmount: z.number().positive(),
      targetDate: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export const updateProfileSchema = financialProfileFieldsSchema.extend({
  onboardingCompleted: z.boolean().optional(),
  onboardingStep: z.number().int().min(1).max(5).optional(),
});

export type UpdateOnboardingInput = z.infer<typeof updateOnboardingSchema>;
export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const summaryQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Month must be in YYYY-MM format")
    .optional(),
});

export const transactionsQuerySchema = z.object({
  type: z.enum(["all", "income", "expense"]).optional().default("all"),
  category: z.string().trim().max(60).optional(),
  period: z.enum(["this_month", "last_month", "all"]).optional().default("this_month"),
});

export const createIncomeSchema = z.object({
  source: z.string().trim().min(1).max(100),
  amount: z.number().positive(),
  frequency: z.enum(["monthly", "biweekly", "weekly", "annual", "one-time"]).default("monthly"),
});

export const updateIncomeSchema = createIncomeSchema.partial();

export const createTransactionSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive(),
  category: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(200),
  date: z.string().optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const upsertBudgetSchema = z.object({
  category: z.string().trim().min(1).max(60),
  monthlyLimit: z.number().positive(),
});

export const createGoalSchema = z.object({
  title: z.string().trim().min(1).max(120),
  targetAmount: z.number().positive(),
  currentAmount: z.number().min(0).optional().default(0),
  targetDate: z.string().nullable().optional(),
});

export const updateGoalSchema = createGoalSchema.partial();

export const contributeGoalSchema = z.object({
  amount: z.number().positive(),
});

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type UpdateIncomeInput = z.infer<typeof updateIncomeSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>;
export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
export type ContributeGoalInput = z.infer<typeof contributeGoalSchema>;
export type TransactionsQueryInput = z.infer<typeof transactionsQuerySchema>;

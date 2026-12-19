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
});

export const updateOnboardingSchema = financialProfileFieldsSchema.extend({
  onboardingStep: z.number().int().min(1).max(5).optional(),
});

export const completeOnboardingSchema = financialProfileFieldsSchema;

export const updateProfileSchema = financialProfileFieldsSchema.extend({
  onboardingCompleted: z.boolean().optional(),
  onboardingStep: z.number().int().min(1).max(5).optional(),
});

export type UpdateOnboardingInput = z.infer<typeof updateOnboardingSchema>;
export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

import { z } from "zod";

export const VOICE_AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55+"] as const;
export const VOICE_EMPLOYMENT_STATUSES = [
  "Employed",
  "Self-Employed",
  "Student",
  "Freelancer",
  "Unemployed",
  "Retired",
] as const;
export const VOICE_PAY_FREQUENCIES = ["monthly", "biweekly", "weekly", "annual"] as const;
export const VOICE_OPTIONAL_NONE_FIELDS = [
  "occupation",
  "currentSavings",
  "monthlyExpenses",
  "existingDebt",
  "savingsGoal",
  "financialChallenges",
] as const;

export const onboardingVoiceRequestSchema = z.object({
  transcript: z.string().trim().min(1, "Transcript must not be empty").max(4000),
  explicitlyResolvedFields: z.array(z.enum(VOICE_OPTIONAL_NONE_FIELDS)).optional(),
  isEditMode: z.boolean().optional(),
  currentProfile: z
    .object({
      ageRange: z.string().nullable().optional(),
      employmentStatus: z.string().nullable().optional(),
      occupation: z.string().nullable().optional(),
      currency: z.string().optional(),
      monthlyIncome: z.number().optional(),
      primaryIncomeSource: z.string().nullable().optional(),
      additionalIncomeSources: z
        .array(z.object({ source: z.string(), amount: z.number() }))
        .optional(),
      payFrequency: z.string().optional(),
      monthlyExpenses: z.record(z.string(), z.number()).optional(),
      currentSavings: z.number().optional(),
      existingDebt: z.number().optional(),
      monthlyDebtRepayment: z.number().optional(),
      otherCommitments: z.number().optional(),
      financialGoals: z.array(z.string()).optional(),
      financialChallenges: z.array(z.string()).optional(),
      overallMonthlyBudget: z.number().min(0).optional(),
      initialSavingsGoal: z
        .object({
          title: z.string(),
          targetAmount: z.number().positive(),
        })
        .nullable()
        .optional(),
    })
    .optional(),
});

export type OnboardingVoiceRequestInput = z.infer<typeof onboardingVoiceRequestSchema>;

export const onboardingVoiceExtractionSchema = z.object({
  ageRange: z.enum(VOICE_AGE_RANGES).nullable().describe("Matched age bracket if mentioned."),
  employmentStatus: z
    .enum(VOICE_EMPLOYMENT_STATUSES)
    .nullable()
    .describe("Employment status if mentioned."),
  occupation: z.string().nullable().describe("Job title or role if mentioned."),
  currency: z
    .enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"])
    .nullable()
    .describe("Currency code if mentioned (e.g., rupees -> INR, dollars -> USD)."),
  monthlyIncome: z.number().min(0).nullable().describe("Primary monthly income amount if stated."),
  primaryIncomeSource: z
    .enum(["Salary", "Freelance", "Business", "Investments", "Other"])
    .nullable()
    .describe("Primary income source if stated."),
  payFrequency: z.enum(VOICE_PAY_FREQUENCIES).nullable().describe("Pay cycle if stated."),
  monthlyExpenses: z
    .object({
      housing: z.number().min(0).nullable(),
      groceries: z.number().min(0).nullable(),
      transportation: z.number().min(0).nullable(),
      utilities: z.number().min(0).nullable(),
      shopping: z.number().min(0).nullable(),
      entertainment: z.number().min(0).nullable(),
      subscriptions: z.number().min(0).nullable(),
      healthcare: z.number().min(0).nullable(),
      other: z.number().min(0).nullable(),
    })
    .describe("Monthly expense amounts explicitly mentioned by category; null if not mentioned."),
  currentSavings: z.number().min(0).nullable().describe("Current savings amount if stated."),
  existingDebt: z.number().min(0).nullable().describe("Total existing debt if stated."),
  monthlyDebtRepayment: z
    .number()
    .min(0)
    .nullable()
    .describe("Monthly debt repayment amount if stated."),
  otherCommitments: z
    .number()
    .min(0)
    .nullable()
    .describe("Other monthly financial commitments if stated."),
  financialGoals: z
    .array(z.string())
    .nullable()
    .describe("Financial goals mentioned, mapped to concise labels when possible."),
  financialChallenges: z
    .array(z.string())
    .nullable()
    .describe("Financial challenges mentioned, mapped to concise labels when possible."),
  overallMonthlyBudget: z
    .number()
    .positive()
    .nullable()
    .describe(
      "Overall monthly spending budget limit stated by the user (required field, must be > 0).",
    ),
  initialSavingsGoal: z
    .object({
      title: z.string().trim().min(1).max(120),
      targetAmount: z.number().positive(),
    })
    .nullable()
    .describe("Concrete savings goal (name + target amount) if mentioned, else null."),
  explicitlyNoneFields: z
    .array(z.enum(VOICE_OPTIONAL_NONE_FIELDS))
    .describe(
      "Include a field ONLY when the user explicitly states they have none, zero, skip, or no challenges/debt/savings goal/expenses/occupation for it. Never include required fields like ageRange, currency, monthlyIncome, or overallMonthlyBudget.",
    ),
  replyText: z
    .string()
    .describe(
      "Nemo's friendly, concise 1-2 sentence response briefly acknowledging what was captured and asking EXACTLY ONE question for the single next missing field (or confirming readiness to finish).",
    ),
  isCompleteSuggestion: z
    .boolean()
    .describe(
      "True when all required and optional profile items are either filled OR listed in explicitlyResolvedFields / explicitlyNoneFields.",
    ),
});

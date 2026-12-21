import { z } from "zod";

export const STATEMENT_CATEGORIES = [
  "housing",
  "groceries",
  "transportation",
  "utilities",
  "shopping",
  "entertainment",
  "subscriptions",
  "healthcare",
  "income",
  "other",
] as const;

export const extractedTransactionSchema = z.object({
  date: z.string().describe("Transaction date in YYYY-MM-DD format"),
  description: z.string().min(1).max(200).describe("Clean merchant or transaction description"),
  amount: z.number().positive().describe("Positive transaction amount"),
  type: z.enum(["income", "expense"]),
  category: z.enum(STATEMENT_CATEGORIES),
});

export const suggestedIncomeSourceSchema = z.object({
  source: z.string().min(1).max(100).describe("Employer or company name for recurring payroll"),
  amount: z.number().positive().describe("Credited amount"),
  reason: z
    .string()
    .max(120)
    .describe("Brief reason why this looks like a recurring salary/payroll"),
});

export const statementExtractionSchema = z.object({
  transactions: z.array(extractedTransactionSchema),
  suggestedIncomeSources: z
    .array(suggestedIncomeSourceSchema)
    .max(5)
    .describe(
      "ONLY clear company/employer salary or payroll credits. NEVER include P2P, UPI transfers, or refunds. Return [] if none.",
    ),
  summary: z.object({
    totalIncome: z.number().min(0),
    totalExpenses: z.number().min(0),
    netCashflow: z.number(),
    topCategories: z.array(z.string()).max(5),
    detectedSubscriptions: z.array(z.string()).max(15),
    note: z.string().max(400),
  }),
});

export const confirmStatementSchema = z.object({
  transactions: z
    .array(
      z.object({
        date: z.string().trim().min(4).max(32),
        description: z.string().trim().min(1).max(200),
        amount: z.number().positive(),
        type: z.enum(["income", "expense"]),
        category: z.string().trim().min(1).max(60),
      }),
    )
    .min(1, "At least one transaction is required to import")
    .max(500),
  replaceOnboardingEstimates: z.boolean().optional().default(false),
  confirmedIncomeSources: z
    .array(
      z.object({
        source: z.string().trim().min(1).max(100),
        amount: z.number().positive(),
      }),
    )
    .max(5)
    .optional()
    .default([]),
});

export type StatementExtractionResult = z.infer<typeof statementExtractionSchema>;
export type ConfirmStatementInput = z.infer<typeof confirmStatementSchema>;

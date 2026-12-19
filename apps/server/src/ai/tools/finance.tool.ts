import { tool } from "ai";
import { z } from "zod";
import {
  getFinanceSummary,
  listBudgets,
  listGoals,
  listTransactions,
} from "../../modules/finance/finance.service.js";

/**
 * Creates user-scoped financial tools so Nemo can query live database records on demand.
 */
export function createFinanceTools(userId: string) {
  return {
    getFinancialSummary: tool({
      description:
        "Get the user's current monthly financial summary including monthly income, monthly expenses, available balance, savings, debt, expense category breakdown, and whether figures are actual or estimated.",
      inputSchema: z.object({
        month: z
          .string()
          .regex(/^\d{4}-\d{2}$/)
          .optional()
          .describe("Optional month in YYYY-MM format; defaults to the current month."),
      }),
      execute: async ({ month }) => {
        const summary = await getFinanceSummary(userId, month);
        return {
          month: summary.month,
          currency: summary.currency,
          dataMode: summary.dataMode,
          totalMonthlyIncome: summary.totalMonthlyIncome,
          totalMonthlyExpenses: summary.totalMonthlyExpenses,
          availableBalance: summary.availableBalance,
          currentSavings: summary.currentSavings,
          existingDebt: summary.existingDebt,
          monthlyDebtRepayment: summary.monthlyDebtRepayment,
          expenseBreakdown: summary.expenseBreakdown,
        };
      },
    }),

    getTransactions: tool({
      description:
        "List the user's recorded transactions filtered by type, category, or time period.",
      inputSchema: z.object({
        type: z.enum(["all", "income", "expense"]).optional().default("all"),
        category: z.string().optional().describe("Optional category like housing, groceries, etc."),
        period: z.enum(["this_month", "last_month", "all"]).optional().default("this_month"),
      }),
      execute: async ({ type, category, period }) => {
        const items = await listTransactions(userId, { type, category, period });
        return {
          count: items.length,
          transactions: items.slice(0, 25).map((t) => ({
            date: t.date.toISOString().slice(0, 10),
            type: t.type,
            category: t.category,
            description: t.description,
            amount: t.amount,
            isEstimated: t.isEstimated,
            source: t.source,
          })),
        };
      },
    }),

    getBudgetStatus: tool({
      description:
        "Get the user's monthly budgets (overall and per-category) with spent, remaining, and over-budget flags.",
      inputSchema: z.object({}),
      execute: async () => {
        const [summary, rawBudgets] = await Promise.all([
          getFinanceSummary(userId),
          listBudgets(userId),
        ]);
        return {
          currency: summary.currency,
          totalBudgets: rawBudgets.length,
          budgets: summary.budgetStatus,
        };
      },
    }),

    getSavingsGoals: tool({
      description: "Get the user's savings goals, target amounts, and current progress.",
      inputSchema: z.object({}),
      execute: async () => {
        const goals = await listGoals(userId);
        return {
          count: goals.length,
          goals: goals.map((g) => ({
            title: g.title,
            currentAmount: g.currentAmount,
            targetAmount: g.targetAmount,
            percentComplete:
              g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 1000) / 10 : 0,
            targetDate: g.targetDate ? g.targetDate.toISOString().slice(0, 10) : null,
          })),
        };
      },
    }),
  };
}

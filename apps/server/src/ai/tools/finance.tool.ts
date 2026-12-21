import { tool } from "ai";
import { z } from "zod";
import {
  contributeToGoal,
  createGoal,
  createIncome,
  createTransaction,
  deleteBudget,
  deleteGoal,
  deleteIncome,
  deleteTransaction,
  getFinanceSummary,
  listBudgets,
  listGoals,
  listIncomes,
  listTransactions,
  updateFinancialProfile,
  updateGoal,
  updateIncome,
  updateTransaction,
  upsertBudget,
} from "../../modules/finance/finance.service.js";

/**
 * Creates user-scoped financial tools so Nemo can query and manage live database records.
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
        "List the user's recorded transactions (including their UUID id) filtered by type, category, or time period. Omit `category` to fetch all categories in a single call instead of calling once per category.",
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
            id: t.id,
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

    createTransaction: tool({
      description:
        "Log a new expense or income transaction directly into the user's account. Use this immediately whenever the user asks to record, log, or add an expense or income.",
      inputSchema: z.object({
        type: z.enum(["income", "expense"]).describe("Whether this is an expense or income."),
        amount: z.number().positive().describe("Positive numeric amount."),
        category: z
          .string()
          .trim()
          .min(1)
          .max(60)
          .describe(
            "Category such as housing, groceries, dining, transportation, utilities, shopping, entertainment, subscriptions, healthcare, income, or other.",
          ),
        description: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .describe("Short description of the transaction (e.g. 'Coffee', 'Swiggy', 'Salary')."),
        date: z
          .string()
          .optional()
          .describe("Optional ISO date (YYYY-MM-DD); defaults to today if omitted."),
      }),
      execute: async ({ type, amount, category, description, date }) => {
        const { transaction: created, budgetAlert } = await createTransaction(userId, {
          type,
          amount,
          category: category.toLowerCase(),
          description,
          ...(date ? { date } : {}),
        });
        return {
          mutated: true,
          summary: `Added ${type} "${created.description}" (${created.amount}) in ${created.category}`,
          transaction: {
            id: created.id,
            type: created.type,
            amount: created.amount,
            category: created.category,
            description: created.description,
            date: created.date.toISOString().slice(0, 10),
          },
          budgetAlert,
        };
      },
    }),

    updateTransaction: tool({
      description:
        "Update an existing transaction by its UUID id. Call getTransactions first if you need the transactionId.",
      inputSchema: z.object({
        transactionId: z.string().uuid().describe("UUID of the transaction to update."),
        type: z.enum(["income", "expense"]).optional(),
        amount: z.number().positive().optional(),
        category: z.string().trim().min(1).max(60).optional(),
        description: z.string().trim().min(1).max(200).optional(),
        date: z.string().optional(),
      }),
      execute: async ({ transactionId, type, amount, category, description, date }) => {
        const updated = await updateTransaction(userId, transactionId, {
          ...(type !== undefined ? { type } : {}),
          ...(amount !== undefined ? { amount } : {}),
          ...(category !== undefined ? { category: category.toLowerCase() } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(date !== undefined ? { date } : {}),
        });
        return {
          mutated: true,
          summary: `Updated "${updated.description}" (${updated.amount})`,
          transaction: {
            id: updated.id,
            type: updated.type,
            amount: updated.amount,
            category: updated.category,
            description: updated.description,
            date: updated.date.toISOString().slice(0, 10),
          },
        };
      },
    }),

    deleteTransaction: tool({
      description:
        "Delete a transaction by its UUID id. Destructive action: ONLY call this AFTER the user has confirmed via `requestConfirmation`, passing confirmed=true. Never call this with confirmed=false on the same turn as `requestConfirmation`.",
      inputSchema: z.object({
        transactionId: z.string().uuid().describe("UUID of the transaction to delete."),
        description: z
          .string()
          .optional()
          .describe("Human-readable label of the transaction for confirmation display."),
        confirmed: z
          .boolean()
          .optional()
          .default(false)
          .describe("Set true only after explicit user confirmation."),
      }),
      execute: async ({ transactionId, description, confirmed }) => {
        if (!confirmed) {
          return {
            requiresConfirmation: true,
            actionType: "delete_transaction",
            targetId: transactionId,
            actionSummary: description
              ? `Delete transaction "${description}"`
              : "Delete selected transaction",
          };
        }
        const deleted = await deleteTransaction(userId, transactionId);
        return {
          mutated: true,
          summary: description ? `Deleted "${description}"` : "Deleted transaction",
          deletedId: deleted.id,
        };
      },
    }),

    getIncomeSources: tool({
      description: "List the user's recurring or recorded income sources with their UUID ids.",
      inputSchema: z.object({}),
      execute: async () => {
        const items = await listIncomes(userId);
        return {
          count: items.length,
          incomes: items.map((inc) => ({
            id: inc.id,
            source: inc.source,
            amount: inc.amount,
            frequency: inc.frequency,
            isEstimated: inc.isEstimated,
          })),
        };
      },
    }),

    createIncome: tool({
      description: "Add a recurring or one-time income source for the user.",
      inputSchema: z.object({
        source: z.string().trim().min(1).max(100),
        amount: z.number().positive(),
        frequency: z
          .enum(["monthly", "biweekly", "weekly", "annual", "one-time"])
          .optional()
          .default("monthly"),
      }),
      execute: async ({ source, amount, frequency }) => {
        const created = await createIncome(userId, { source, amount, frequency });
        return {
          mutated: true,
          summary: `Added income "${created.source}" (${created.amount}/${created.frequency})`,
          income: {
            id: created.id,
            source: created.source,
            amount: created.amount,
            frequency: created.frequency,
          },
        };
      },
    }),

    updateIncome: tool({
      description: "Update an existing income source by its UUID id.",
      inputSchema: z.object({
        incomeId: z.string().uuid(),
        source: z.string().trim().min(1).max(100).optional(),
        amount: z.number().positive().optional(),
        frequency: z.enum(["monthly", "biweekly", "weekly", "annual", "one-time"]).optional(),
      }),
      execute: async ({ incomeId, source, amount, frequency }) => {
        const updated = await updateIncome(userId, incomeId, {
          ...(source !== undefined ? { source } : {}),
          ...(amount !== undefined ? { amount } : {}),
          ...(frequency !== undefined ? { frequency } : {}),
        });
        return {
          mutated: true,
          summary: `Updated income "${updated.source}" (${updated.amount})`,
          income: {
            id: updated.id,
            source: updated.source,
            amount: updated.amount,
            frequency: updated.frequency,
          },
        };
      },
    }),

    deleteIncome: tool({
      description:
        "Delete an income source by its UUID id. Destructive action: ONLY call this AFTER the user has confirmed via `requestConfirmation`, passing confirmed=true. Never call this with confirmed=false on the same turn as `requestConfirmation`.",
      inputSchema: z.object({
        incomeId: z.string().uuid(),
        source: z.string().optional(),
        confirmed: z.boolean().optional().default(false),
      }),
      execute: async ({ incomeId, source, confirmed }) => {
        if (!confirmed) {
          return {
            requiresConfirmation: true,
            actionType: "delete_income",
            targetId: incomeId,
            actionSummary: source ? `Delete income source "${source}"` : "Delete income source",
          };
        }
        const deleted = await deleteIncome(userId, incomeId);
        return {
          mutated: true,
          summary: source ? `Deleted "${source}"` : "Deleted income source",
          deletedId: deleted.id,
        };
      },
    }),

    getBudgetStatus: tool({
      description:
        "Get the user's monthly budgets (overall and per-category) with ids, spent, remaining, and over-budget flags.",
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

    upsertBudget: tool({
      description:
        "Create or update monthly budget limits for 'overall' or spending categories. Pass `items` to set multiple category budgets in a single call, or `category` + `monthlyLimit` for one.",
      inputSchema: z.object({
        category: z
          .string()
          .trim()
          .min(1)
          .max(60)
          .optional()
          .describe("Use 'overall' or a category name (when setting a single budget)."),
        monthlyLimit: z.number().positive().optional(),
        items: z
          .array(
            z.object({
              category: z.string().trim().min(1).max(60),
              monthlyLimit: z.number().positive(),
            }),
          )
          .min(1)
          .max(20)
          .optional()
          .describe("Batch multiple category budgets in one tool call."),
      }),
      execute: async ({ category, monthlyLimit, items }) => {
        const entries =
          items && items.length > 0
            ? items
            : category && monthlyLimit !== undefined
              ? [{ category, monthlyLimit }]
              : [];

        if (entries.length === 0) {
          throw new Error("Provide either `items` or both `category` and `monthlyLimit`.");
        }

        const savedList = await Promise.all(
          entries.map((entry) =>
            upsertBudget(userId, {
              category: entry.category.toLowerCase(),
              monthlyLimit: entry.monthlyLimit,
            }),
          ),
        );

        return {
          mutated: true,
          summary:
            savedList.length === 1
              ? `Set ${savedList[0].category} budget to ${savedList[0].monthlyLimit}/month`
              : `Updated ${savedList.length} category budgets`,
          budgets: savedList.map((saved) => ({
            id: saved.id,
            category: saved.category,
            monthlyLimit: saved.monthlyLimit,
          })),
        };
      },
    }),

    deleteBudget: tool({
      description:
        "Delete a monthly budget by its UUID id. Destructive action: ONLY call this AFTER the user has confirmed via `requestConfirmation`, passing confirmed=true. Never call this with confirmed=false on the same turn as `requestConfirmation`.",
      inputSchema: z.object({
        budgetId: z.string().uuid(),
        category: z.string().optional(),
        confirmed: z.boolean().optional().default(false),
      }),
      execute: async ({ budgetId, category, confirmed }) => {
        if (!confirmed) {
          return {
            requiresConfirmation: true,
            actionType: "delete_budget",
            targetId: budgetId,
            actionSummary: category ? `Delete ${category} budget` : "Delete budget",
          };
        }
        const deleted = await deleteBudget(userId, budgetId);
        return {
          mutated: true,
          summary: category ? `Deleted ${category} budget` : "Deleted budget",
          deletedId: deleted.id,
        };
      },
    }),

    getSavingsGoals: tool({
      description: "Get the user's savings goals, UUID ids, target amounts, and current progress.",
      inputSchema: z.object({}),
      execute: async () => {
        const goals = await listGoals(userId);
        return {
          count: goals.length,
          goals: goals.map((g) => ({
            id: g.id,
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

    createGoal: tool({
      description: "Create a new savings goal for the user.",
      inputSchema: z.object({
        title: z.string().trim().min(1).max(120),
        targetAmount: z.number().positive(),
        currentAmount: z.number().min(0).optional().default(0),
        targetDate: z.string().nullable().optional(),
      }),
      execute: async ({ title, targetAmount, currentAmount, targetDate }) => {
        const created = await createGoal(userId, {
          title,
          targetAmount,
          currentAmount,
          targetDate,
        });
        return {
          mutated: true,
          summary: `Created goal "${created.title}" (${created.targetAmount})`,
          goal: {
            id: created.id,
            title: created.title,
            currentAmount: created.currentAmount,
            targetAmount: created.targetAmount,
          },
        };
      },
    }),

    updateGoal: tool({
      description: "Update an existing savings goal by its UUID id.",
      inputSchema: z.object({
        goalId: z.string().uuid(),
        title: z.string().trim().min(1).max(120).optional(),
        targetAmount: z.number().positive().optional(),
        currentAmount: z.number().min(0).optional(),
        targetDate: z.string().nullable().optional(),
      }),
      execute: async ({ goalId, title, targetAmount, currentAmount, targetDate }) => {
        const updated = await updateGoal(userId, goalId, {
          ...(title !== undefined ? { title } : {}),
          ...(targetAmount !== undefined ? { targetAmount } : {}),
          ...(currentAmount !== undefined ? { currentAmount } : {}),
          ...(targetDate !== undefined ? { targetDate } : {}),
        });
        return {
          mutated: true,
          summary: `Updated goal "${updated.title}"`,
          goal: {
            id: updated.id,
            title: updated.title,
            currentAmount: updated.currentAmount,
            targetAmount: updated.targetAmount,
          },
        };
      },
    }),

    contributeToGoal: tool({
      description: "Add money toward an existing savings goal by its UUID id.",
      inputSchema: z.object({
        goalId: z.string().uuid(),
        amount: z.number().positive(),
      }),
      execute: async ({ goalId, amount }) => {
        const updated = await contributeToGoal(userId, goalId, { amount });
        return {
          mutated: true,
          summary: `Added ${amount} toward "${updated.title}"`,
          goal: {
            id: updated.id,
            title: updated.title,
            currentAmount: updated.currentAmount,
            targetAmount: updated.targetAmount,
          },
        };
      },
    }),

    deleteGoal: tool({
      description:
        "Delete a savings goal by its UUID id. Destructive action: ONLY call this AFTER the user has confirmed via `requestConfirmation`, passing confirmed=true. Never call this with confirmed=false on the same turn as `requestConfirmation`.",
      inputSchema: z.object({
        goalId: z.string().uuid(),
        title: z.string().optional(),
        confirmed: z.boolean().optional().default(false),
      }),
      execute: async ({ goalId, title, confirmed }) => {
        if (!confirmed) {
          return {
            requiresConfirmation: true,
            actionType: "delete_goal",
            targetId: goalId,
            actionSummary: title ? `Delete goal "${title}"` : "Delete savings goal",
          };
        }
        const deleted = await deleteGoal(userId, goalId);
        return {
          mutated: true,
          summary: title ? `Deleted goal "${title}"` : "Deleted savings goal",
          deletedId: deleted.id,
        };
      },
    }),

    updateFinancialProfile: tool({
      description:
        "Update the user's financial profile (savings, debt, monthly income estimate, fixed expenses, pay frequency, employment status, occupation, or financial goals).",
      inputSchema: z.object({
        monthlyIncome: z.number().min(0).optional(),
        currentSavings: z.number().min(0).optional(),
        existingDebt: z.number().min(0).optional(),
        monthlyDebtRepayment: z.number().min(0).optional(),
        payFrequency: z.string().trim().max(40).optional(),
        employmentStatus: z.string().trim().max(60).nullable().optional(),
        occupation: z.string().trim().max(100).nullable().optional(),
        financialGoals: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
      }),
      execute: async (input) => {
        const updated = await updateFinancialProfile(userId, input);
        return {
          mutated: true,
          summary: "Updated financial profile",
          profile: {
            currency: updated.currency,
            monthlyIncome: updated.monthlyIncome,
            currentSavings: updated.currentSavings,
            existingDebt: updated.existingDebt,
            payFrequency: updated.payFrequency,
            employmentStatus: updated.employmentStatus,
            occupation: updated.occupation,
          },
        };
      },
    }),

    simulatePurchase: tool({
      description:
        "Deterministically calculate whether the user can afford a planned purchase or expense based on their live monthly available balance and current savings.",
      inputSchema: z.object({
        itemName: z.string().trim().min(1).max(100),
        amount: z.number().positive(),
        monthsToSave: z.number().int().min(1).max(60).optional().default(1),
      }),
      execute: async ({ itemName, amount, monthsToSave }) => {
        const summary = await getFinanceSummary(userId);
        const monthlySavingsNeeded = Math.round((amount / monthsToSave) * 100) / 100;
        const canAffordThisMonth = summary.availableBalance >= amount;
        const canAffordFromSavings = summary.currentSavings >= amount;
        const remainingMonthlyBalanceAfter =
          Math.round((summary.availableBalance - monthlySavingsNeeded) * 100) / 100;
        const estimatedMonthsAtCurrentSurplus =
          summary.availableBalance > 0 ? Math.ceil(amount / summary.availableBalance) : null;

        return {
          itemName,
          amount,
          currency: summary.currency,
          monthsToSave,
          monthlySavingsNeeded,
          monthlyAvailableBalance: summary.availableBalance,
          currentSavings: summary.currentSavings,
          canAffordThisMonth,
          canAffordFromSavings,
          remainingMonthlyBalanceAfter,
          estimatedMonthsAtCurrentSurplus,
        };
      },
    }),

    projectSavingsGoal: tool({
      description:
        "Project how many months and which calendar month it will take to reach a savings target given current savings and a monthly contribution.",
      inputSchema: z.object({
        goalTitle: z.string().trim().min(1).max(100),
        targetAmount: z.number().positive(),
        currentAmount: z.number().min(0).optional().default(0),
        monthlyContribution: z
          .number()
          .positive()
          .optional()
          .describe("Optional monthly contribution; defaults to 50% of current monthly surplus."),
      }),
      execute: async ({ goalTitle, targetAmount, currentAmount, monthlyContribution }) => {
        const summary = await getFinanceSummary(userId);
        const remainingAmount = Math.max(0, Math.round((targetAmount - currentAmount) * 100) / 100);
        const effectiveMonthly =
          monthlyContribution ??
          (summary.availableBalance > 0 ? Math.round(summary.availableBalance * 50) / 100 : 0);

        if (remainingAmount === 0) {
          return {
            goalTitle,
            currency: summary.currency,
            remainingAmount: 0,
            monthsToReach: 0,
            projectedCompletionMonth: new Date().toISOString().slice(0, 7),
            monthlyContributionUsed: effectiveMonthly,
          };
        }

        if (effectiveMonthly <= 0) {
          return {
            goalTitle,
            currency: summary.currency,
            remainingAmount,
            monthsToReach: null,
            projectedCompletionMonth: null,
            monthlyContributionUsed: 0,
            note: "No positive monthly surplus or contribution specified.",
          };
        }

        const monthsToReach = Math.ceil(remainingAmount / effectiveMonthly);
        const targetDate = new Date();
        targetDate.setUTCMonth(targetDate.getUTCMonth() + monthsToReach);

        return {
          goalTitle,
          currency: summary.currency,
          remainingAmount,
          monthsToReach,
          projectedCompletionMonth: targetDate.toISOString().slice(0, 7),
          monthlyContributionUsed: effectiveMonthly,
          isWithinCurrentSurplus: effectiveMonthly <= summary.availableBalance,
        };
      },
    }),
  };
}

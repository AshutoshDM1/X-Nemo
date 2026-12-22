import {
  and,
  budgets,
  db,
  desc,
  eq,
  type FinancialProfile,
  financialProfiles,
  gte,
  incomes,
  lt,
  type MonthlyExpensesMap,
  savingsGoals,
  sql,
  transactions,
  userPreferences,
} from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import {
  notifyBudgetAndCashflowEvents,
  notifyGoalMilestone,
} from "../notifications/notifications.service.js";
import type {
  CompleteOnboardingInput,
  ContributeGoalInput,
  CreateGoalInput,
  CreateIncomeInput,
  CreateTransactionInput,
  TransactionsQueryInput,
  UpdateGoalInput,
  UpdateIncomeInput,
  UpdateOnboardingInput,
  UpdateProfileInput,
  UpdateTransactionInput,
  UpsertBudgetInput,
} from "./finance.schema.js";

const EXPENSE_CATEGORY_LABELS: Record<keyof MonthlyExpensesMap, string> = {
  housing: "Housing & Rent",
  groceries: "Groceries",
  transportation: "Transportation",
  utilities: "Utilities & Bills",
  shopping: "Shopping",
  entertainment: "Entertainment",
  subscriptions: "Subscriptions",
  healthcare: "Healthcare",
  other: "Other Expenses",
};

function buildProfileUpdates(
  input: UpdateOnboardingInput | CompleteOnboardingInput | UpdateProfileInput,
  existing?: FinancialProfile,
) {
  return {
    ...(input.ageRange !== undefined ? { ageRange: input.ageRange } : {}),
    ...(input.employmentStatus !== undefined ? { employmentStatus: input.employmentStatus } : {}),
    ...(input.occupation !== undefined ? { occupation: input.occupation } : {}),
    ...(input.currency !== undefined ? { currency: input.currency } : {}),
    ...(input.monthlyIncome !== undefined ? { monthlyIncome: input.monthlyIncome } : {}),
    ...(input.primaryIncomeSource !== undefined
      ? { primaryIncomeSource: input.primaryIncomeSource }
      : {}),
    ...(input.additionalIncomeSources !== undefined
      ? { additionalIncomeSources: input.additionalIncomeSources }
      : {}),
    ...(input.payFrequency !== undefined ? { payFrequency: input.payFrequency } : {}),
    ...(input.monthlyExpenses !== undefined
      ? {
          monthlyExpenses: {
            ...(existing?.monthlyExpenses ?? {}),
            ...input.monthlyExpenses,
          },
        }
      : {}),
    ...(input.currentSavings !== undefined ? { currentSavings: input.currentSavings } : {}),
    ...(input.existingDebt !== undefined ? { existingDebt: input.existingDebt } : {}),
    ...(input.monthlyDebtRepayment !== undefined
      ? { monthlyDebtRepayment: input.monthlyDebtRepayment }
      : {}),
    ...(input.otherCommitments !== undefined ? { otherCommitments: input.otherCommitments } : {}),
    ...(input.financialGoals !== undefined ? { financialGoals: input.financialGoals } : {}),
    ...(input.financialChallenges !== undefined
      ? { financialChallenges: input.financialChallenges }
      : {}),
    ...(input.resolvedFields !== undefined
      ? {
          resolvedFields: {
            ...(existing?.resolvedFields ?? {}),
            ...input.resolvedFields,
          },
        }
      : {}),
    updatedAt: new Date(),
  };
}

export async function getOrCreateFinancialProfile(userId: string): Promise<FinancialProfile> {
  const [existing] = await db
    .select()
    .from(financialProfiles)
    .where(eq(financialProfiles.userId, userId));

  if (existing) {
    return existing;
  }

  const [created] = await db.insert(financialProfiles).values({ userId }).returning();
  return created;
}

export type HydratedFinancialProfile = FinancialProfile & {
  overallMonthlyBudget?: number | null;
  initialSavingsGoal?: {
    title: string;
    targetAmount: number;
    targetDate?: string;
  } | null;
};

/**
 * Returns the user's financial profile hydrated with their overall monthly budget
 * and latest savings goal so onboarding/edit mode always reflects saved DB state.
 */
export async function getHydratedFinancialProfile(
  userId: string,
): Promise<HydratedFinancialProfile> {
  const [profile, overallBudgetRows, latestGoalRows] = await Promise.all([
    getOrCreateFinancialProfile(userId),
    db
      .select({ monthlyLimit: budgets.monthlyLimit })
      .from(budgets)
      .where(and(eq(budgets.userId, userId), eq(budgets.category, "overall")))
      .limit(1),
    db
      .select({
        title: savingsGoals.title,
        targetAmount: savingsGoals.targetAmount,
        targetDate: savingsGoals.targetDate,
      })
      .from(savingsGoals)
      .where(eq(savingsGoals.userId, userId))
      .orderBy(desc(savingsGoals.createdAt))
      .limit(1),
  ]);

  const overallBudget = overallBudgetRows[0]?.monthlyLimit ?? null;
  const latestGoal = latestGoalRows[0]
    ? {
        title: latestGoalRows[0].title,
        targetAmount: latestGoalRows[0].targetAmount,
        ...(latestGoalRows[0].targetDate
          ? { targetDate: latestGoalRows[0].targetDate.toISOString() }
          : {}),
      }
    : null;

  return {
    ...profile,
    overallMonthlyBudget: overallBudget,
    initialSavingsGoal: latestGoal,
  };
}

async function syncUserCurrencyPreference(
  executor: Pick<typeof db, "insert">,
  userId: string,
  currency: string,
) {
  await executor
    .insert(userPreferences)
    .values({ userId, currency })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: { currency, updatedAt: new Date() },
    });
}

export async function saveOnboardingProgress(
  userId: string,
  input: UpdateOnboardingInput,
): Promise<FinancialProfile> {
  const existing = await getOrCreateFinancialProfile(userId);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(financialProfiles)
      .set({
        ...buildProfileUpdates(input, existing),
        ...(input.onboardingStep !== undefined ? { onboardingStep: input.onboardingStep } : {}),
      })
      .where(eq(financialProfiles.userId, userId))
      .returning();

    if (input.currency !== undefined) {
      await syncUserCurrencyPreference(tx, userId, input.currency);
    }

    return updated;
  });
}

export async function completeOnboarding(
  userId: string,
  input: CompleteOnboardingInput,
): Promise<FinancialProfile> {
  const existing = await getOrCreateFinancialProfile(userId);

  return db.transaction(async (tx) => {
    const [updatedProfile] = await tx
      .update(financialProfiles)
      .set({
        ...buildProfileUpdates(input, existing),
        onboardingStep: 5,
        onboardingCompleted: true,
      })
      .where(eq(financialProfiles.userId, userId))
      .returning();

    // Clear prior onboarding-seeded records so re-running onboarding stays idempotent.
    await tx.delete(incomes).where(and(eq(incomes.userId, userId), eq(incomes.isEstimated, true)));
    await tx
      .delete(transactions)
      .where(and(eq(transactions.userId, userId), eq(transactions.source, "onboarding")));

    if (updatedProfile.monthlyIncome > 0) {
      await tx.insert(incomes).values({
        userId,
        source: updatedProfile.primaryIncomeSource?.trim() || "Primary Income",
        amount: updatedProfile.monthlyIncome,
        frequency: updatedProfile.payFrequency || "monthly",
        isEstimated: true,
      });
    }

    for (const extra of updatedProfile.additionalIncomeSources) {
      if (extra.amount > 0) {
        await tx.insert(incomes).values({
          userId,
          source: extra.source,
          amount: extra.amount,
          frequency: "monthly",
          isEstimated: true,
        });
      }
    }

    const now = new Date();
    const expenseEntries = Object.entries(updatedProfile.monthlyExpenses) as Array<
      [keyof MonthlyExpensesMap, number | undefined]
    >;

    let totalEstimatedExpenses = 0;
    for (const [category, amount] of expenseEntries) {
      if (typeof amount === "number" && amount > 0) {
        totalEstimatedExpenses += amount;
        await tx.insert(transactions).values({
          userId,
          type: "expense",
          amount,
          category,
          description: EXPENSE_CATEGORY_LABELS[category] ?? category,
          date: now,
          isEstimated: true,
          source: "onboarding",
        });
      }
    }

    const targetOverallBudget =
      typeof input.overallMonthlyBudget === "number" && input.overallMonthlyBudget > 0
        ? input.overallMonthlyBudget
        : totalEstimatedExpenses;

    if (targetOverallBudget > 0) {
      const [existingOverallBudget] = await tx
        .select()
        .from(budgets)
        .where(and(eq(budgets.userId, userId), eq(budgets.category, "overall")));

      if (!existingOverallBudget) {
        await tx.insert(budgets).values({
          userId,
          category: "overall",
          monthlyLimit: targetOverallBudget,
        });
      } else if (typeof input.overallMonthlyBudget === "number" && input.overallMonthlyBudget > 0) {
        await tx
          .update(budgets)
          .set({ monthlyLimit: input.overallMonthlyBudget, updatedAt: new Date() })
          .where(eq(budgets.id, existingOverallBudget.id));
      }
    }

    if (input.initialSavingsGoal && input.initialSavingsGoal.targetAmount > 0) {
      const goalTitle = input.initialSavingsGoal.title.trim();
      const [existingGoal] = await tx
        .select({ id: savingsGoals.id })
        .from(savingsGoals)
        .where(and(eq(savingsGoals.userId, userId), eq(savingsGoals.title, goalTitle)));

      if (!existingGoal) {
        const parsedDate = input.initialSavingsGoal.targetDate
          ? new Date(input.initialSavingsGoal.targetDate)
          : null;
        await tx.insert(savingsGoals).values({
          userId,
          title: goalTitle,
          targetAmount: input.initialSavingsGoal.targetAmount,
          currentAmount: 0,
          targetDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
        });
      }
    }

    if (input.currency !== undefined) {
      await syncUserCurrencyPreference(tx, userId, input.currency);
    }

    return updatedProfile;
  });
}

export async function updateFinancialProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<FinancialProfile> {
  const existing = await getOrCreateFinancialProfile(userId);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(financialProfiles)
      .set({
        ...buildProfileUpdates(input, existing),
        ...(input.onboardingStep !== undefined ? { onboardingStep: input.onboardingStep } : {}),
        ...(input.onboardingCompleted !== undefined
          ? { onboardingCompleted: input.onboardingCompleted }
          : {}),
      })
      .where(eq(financialProfiles.userId, userId))
      .returning();

    if (input.currency !== undefined) {
      await syncUserCurrencyPreference(tx, userId, input.currency);
    }

    return updated;
  });
}

function getMonthBounds(monthStr?: string) {
  const now = new Date();
  let year = now.getUTCFullYear();
  let monthIdx = now.getUTCMonth();

  if (monthStr) {
    const [y, m] = monthStr.split("-").map(Number);
    if (Number.isFinite(y) && Number.isFinite(m) && m >= 1 && m <= 12) {
      year = y;
      monthIdx = m - 1;
    }
  }

  const start = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIdx + 1, 1, 0, 0, 0));
  const label = `${year}-${String(monthIdx + 1).padStart(2, "0")}`;
  return { start, end, label };
}

function normalizeIncomeToMonthly(amount: number, frequency: string): number {
  switch (frequency) {
    case "weekly":
      return amount * 4.33;
    case "biweekly":
      return amount * 2.167;
    case "annual":
      return amount / 12;
    default:
      return amount;
  }
}

export async function getFinanceSummary(userId: string, month?: string) {
  const profile = await getOrCreateFinancialProfile(userId);
  const { start, end, label } = getMonthBounds(month);

  const [userIncomes, monthTx, userBudgets, userGoals] = await Promise.all([
    db.select().from(incomes).where(eq(incomes.userId, userId)).orderBy(desc(incomes.createdAt)),
    db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.date, start),
          lt(transactions.date, end),
        ),
      )
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db.select().from(budgets).where(eq(budgets.userId, userId)).orderBy(desc(budgets.createdAt)),
    db
      .select()
      .from(savingsGoals)
      .where(eq(savingsGoals.userId, userId))
      .orderBy(desc(savingsGoals.createdAt)),
  ]);

  const actualIncomes = userIncomes.filter((i) => !i.isEstimated);
  const estimatedIncomes = userIncomes.filter((i) => i.isEstimated);
  const incomeIsEstimated = actualIncomes.length === 0 && estimatedIncomes.length > 0;

  const hasDeclaredIncomes = userIncomes.length > 0;
  const monthIncomeTx = monthTx.filter(
    (t) =>
      t.type === "income" &&
      !t.isEstimated &&
      (t.source === "manual" ||
        (t.source === "statement" &&
          (!hasDeclaredIncomes || !/\b(salary|payroll)\b/i.test(t.description)))),
  );
  const totalMonthlyIncome =
    userIncomes.reduce((sum, i) => sum + normalizeIncomeToMonthly(i.amount, i.frequency), 0) +
    monthIncomeTx.reduce((sum, t) => sum + t.amount, 0);

  const actualExpenseTx = monthTx.filter((t) => t.type === "expense" && !t.isEstimated);
  const estimatedExpenseTx = monthTx.filter((t) => t.type === "expense" && t.isEstimated);
  const activeExpenseTx = actualExpenseTx.length > 0 ? actualExpenseTx : estimatedExpenseTx;
  const expensesAreEstimated = actualExpenseTx.length === 0 && estimatedExpenseTx.length > 0;

  const totalMonthlyExpenses = activeExpenseTx.reduce((sum, t) => sum + t.amount, 0);
  const availableBalance = totalMonthlyIncome - totalMonthlyExpenses;

  const categoryTotals = new Map<string, number>();
  for (const tx of activeExpenseTx) {
    const key = tx.category.trim().toLowerCase();
    categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + tx.amount);
  }

  const expenseBreakdown = Array.from(categoryTotals.entries())
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
      percentage:
        totalMonthlyExpenses > 0 ? Math.round((amount / totalMonthlyExpenses) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const budgetStatus = userBudgets.map((b) => {
    const key = b.category.trim().toLowerCase();
    const spent = key === "overall" ? totalMonthlyExpenses : (categoryTotals.get(key) ?? 0);
    const remaining = b.monthlyLimit - spent;
    const percent = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 1000) / 10 : 0;
    return {
      id: b.id,
      category: b.category,
      monthlyLimit: b.monthlyLimit,
      spent: Math.round(spent * 100) / 100,
      remaining: Math.round(remaining * 100) / 100,
      percent,
      isOverBudget: spent > b.monthlyLimit,
    };
  });

  const dataMode: "actual" | "estimated" | "mixed" =
    !incomeIsEstimated && !expensesAreEstimated
      ? "actual"
      : incomeIsEstimated && expensesAreEstimated
        ? "estimated"
        : "mixed";

  const recentTransactions = monthTx.slice(0, 5);

  return {
    month: label,
    currency: profile.currency,
    dataMode,
    totalMonthlyIncome: Math.round(totalMonthlyIncome * 100) / 100,
    totalMonthlyExpenses: Math.round(totalMonthlyExpenses * 100) / 100,
    availableBalance: Math.round(availableBalance * 100) / 100,
    currentSavings: profile.currentSavings,
    existingDebt: profile.existingDebt,
    monthlyDebtRepayment: profile.monthlyDebtRepayment,
    expenseBreakdown,
    majorExpenses: profile.monthlyExpenses,
    budgetStatus,
    savingsGoals: userGoals,
    recentTransactions,
  };
}

// --- Incomes CRUD ---

export async function listIncomes(userId: string) {
  return db
    .select()
    .from(incomes)
    .where(eq(incomes.userId, userId))
    .orderBy(desc(incomes.createdAt));
}

export async function createIncome(userId: string, input: CreateIncomeInput) {
  const [created] = await db
    .insert(incomes)
    .values({
      userId,
      source: input.source,
      amount: input.amount,
      frequency: input.frequency,
      isEstimated: false,
    })
    .returning();
  return created;
}

export async function updateIncome(userId: string, id: string, input: UpdateIncomeInput) {
  const [updated] = await db
    .update(incomes)
    .set({
      ...(input.source !== undefined ? { source: input.source } : {}),
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      isEstimated: false,
      updatedAt: new Date(),
    })
    .where(and(eq(incomes.id, id), eq(incomes.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "Income record not found");
  }
  return updated;
}

export async function deleteIncome(userId: string, id: string) {
  const [deleted] = await db
    .delete(incomes)
    .where(and(eq(incomes.id, id), eq(incomes.userId, userId)))
    .returning();

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Income record not found");
  }
  return deleted;
}

// --- Transactions CRUD ---

export async function listTransactions(userId: string, query: TransactionsQueryInput) {
  const conditions = [eq(transactions.userId, userId)];

  if (query.type !== "all") {
    conditions.push(eq(transactions.type, query.type));
  }
  if (query.category) {
    conditions.push(sql`lower(${transactions.category}) = ${query.category.trim().toLowerCase()}`);
  }

  if (query.period === "this_month") {
    const { start, end } = getMonthBounds();
    conditions.push(gte(transactions.date, start), lt(transactions.date, end));
  } else if (query.period === "last_month") {
    const now = new Date();
    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const label = `${lastMonth.getUTCFullYear()}-${String(lastMonth.getUTCMonth() + 1).padStart(2, "0")}`;
    const { start, end } = getMonthBounds(label);
    conditions.push(gte(transactions.date, start), lt(transactions.date, end));
  }

  return db
    .select()
    .from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.date), desc(transactions.createdAt));
}

export async function createTransaction(userId: string, input: CreateTransactionInput) {
  const parsedDate = input.date ? new Date(input.date) : new Date();
  const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const normalizedCategory = input.category.trim().toLowerCase();

  const [created] = await db
    .insert(transactions)
    .values({
      userId,
      type: input.type,
      amount: input.amount,
      category: normalizedCategory,
      description: input.description,
      date: validDate,
      isEstimated: false,
      source: "manual",
    })
    .returning();

  let budgetAlert: { category: string; percent: number; isOverBudget: boolean } | null = null;
  let generatedNotifications: Awaited<ReturnType<typeof notifyBudgetAndCashflowEvents>> = [];
  if (input.type === "expense") {
    const summary = await getFinanceSummary(userId);
    const matching = summary.budgetStatus.find(
      (b) =>
        (b.category.trim().toLowerCase() === normalizedCategory || b.category === "overall") &&
        b.percent >= 80,
    );
    if (matching) {
      budgetAlert = {
        category: matching.category,
        percent: matching.percent,
        isOverBudget: matching.isOverBudget,
      };
    }
    generatedNotifications = await notifyBudgetAndCashflowEvents(userId, {
      currency: summary.currency,
      totalMonthlyIncome: summary.totalMonthlyIncome,
      availableBalance: summary.availableBalance,
      budgetStatus: summary.budgetStatus,
      transaction: created,
    });
  }

  return { transaction: created, budgetAlert, generatedNotifications };
}

export async function updateTransaction(userId: string, id: string, input: UpdateTransactionInput) {
  const parsedDate = input.date ? new Date(input.date) : undefined;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : undefined;

  const [updated] = await db
    .update(transactions)
    .set({
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.amount !== undefined ? { amount: input.amount } : {}),
      ...(input.category !== undefined ? { category: input.category.trim().toLowerCase() } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(validDate !== undefined ? { date: validDate } : {}),
      isEstimated: false,
      updatedAt: new Date(),
    })
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }

  if (updated.type === "expense") {
    const summary = await getFinanceSummary(userId);
    await notifyBudgetAndCashflowEvents(userId, {
      currency: summary.currency,
      totalMonthlyIncome: summary.totalMonthlyIncome,
      availableBalance: summary.availableBalance,
      budgetStatus: summary.budgetStatus,
      transaction: updated,
    });
  }

  return updated;
}

export async function deleteTransaction(userId: string, id: string) {
  const [deleted] = await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning();

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }
  return deleted;
}

// --- Budgets CRUD ---

export async function listBudgets(userId: string) {
  return db
    .select()
    .from(budgets)
    .where(eq(budgets.userId, userId))
    .orderBy(desc(budgets.createdAt));
}

export async function upsertBudget(userId: string, input: UpsertBudgetInput) {
  const normalizedCategory = input.category.trim().toLowerCase();
  const [existing] = await db
    .select()
    .from(budgets)
    .where(
      and(eq(budgets.userId, userId), sql`lower(${budgets.category}) = ${normalizedCategory}`),
    );

  if (existing) {
    const [updated] = await db
      .update(budgets)
      .set({
        category: normalizedCategory,
        monthlyLimit: input.monthlyLimit,
        updatedAt: new Date(),
      })
      .where(eq(budgets.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(budgets)
    .values({
      userId,
      category: normalizedCategory,
      monthlyLimit: input.monthlyLimit,
    })
    .returning();
  return created;
}

export async function deleteBudget(userId: string, id: string) {
  const [deleted] = await db
    .delete(budgets)
    .where(and(eq(budgets.id, id), eq(budgets.userId, userId)))
    .returning();

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Budget not found");
  }
  return deleted;
}

// --- Savings Goals CRUD ---

export async function listGoals(userId: string) {
  return db
    .select()
    .from(savingsGoals)
    .where(eq(savingsGoals.userId, userId))
    .orderBy(desc(savingsGoals.createdAt));
}

export async function createGoal(userId: string, input: CreateGoalInput) {
  const parsedDate = input.targetDate ? new Date(input.targetDate) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;

  const [created] = await db
    .insert(savingsGoals)
    .values({
      userId,
      title: input.title,
      targetAmount: input.targetAmount,
      currentAmount: input.currentAmount ?? 0,
      targetDate: validDate,
    })
    .returning();
  return created;
}

export async function updateGoal(userId: string, id: string, input: UpdateGoalInput) {
  const parsedDate =
    input.targetDate === null ? null : input.targetDate ? new Date(input.targetDate) : undefined;
  const validDate =
    parsedDate === null
      ? null
      : parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate
        : undefined;

  const [updated] = await db
    .update(savingsGoals)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.targetAmount !== undefined ? { targetAmount: input.targetAmount } : {}),
      ...(input.currentAmount !== undefined ? { currentAmount: input.currentAmount } : {}),
      ...(validDate !== undefined ? { targetDate: validDate } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "Savings goal not found");
  }

  await notifyGoalMilestone(userId, updated);
  return updated;
}

export async function contributeToGoal(userId: string, id: string, input: ContributeGoalInput) {
  const [existing] = await db
    .select()
    .from(savingsGoals)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)));

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Savings goal not found");
  }

  const [updated] = await db
    .update(savingsGoals)
    .set({
      currentAmount: existing.currentAmount + input.amount,
      updatedAt: new Date(),
    })
    .where(eq(savingsGoals.id, id))
    .returning();

  await notifyGoalMilestone(userId, updated);
  return updated;
}

export async function deleteGoal(userId: string, id: string) {
  const [deleted] = await db
    .delete(savingsGoals)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userId, userId)))
    .returning();

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Savings goal not found");
  }
  return deleted;
}

export type FinancialInsight = {
  id: string;
  title: string;
  description: string;
  tone: "positive" | "warning" | "info";
  prompt: string;
};

export async function getFinancialInsights(userId: string): Promise<FinancialInsight[]> {
  const summary = await getFinanceSummary(userId);
  const insights: FinancialInsight[] = [];
  const sym =
    summary.currency === "INR"
      ? "₹"
      : summary.currency === "EUR"
        ? "€"
        : summary.currency === "GBP"
          ? "£"
          : "$";

  // 1. Over-budget or near-limit alerts
  const overBudget = summary.budgetStatus.find((b) => b.isOverBudget);
  const nearLimit = summary.budgetStatus.find((b) => !b.isOverBudget && b.percent >= 80);

  if (overBudget) {
    const label = overBudget.category === "overall" ? "overall monthly" : overBudget.category;
    insights.push({
      id: "over-budget",
      title: `Over ${label} budget`,
      description: `You've spent ${sym}${overBudget.spent.toFixed(0)} against a ${sym}${overBudget.monthlyLimit.toFixed(0)} limit.`,
      tone: "warning",
      prompt: `I'm over my ${label} budget this month. How can I rebalance my spending?`,
    });
  } else if (nearLimit) {
    const label = nearLimit.category === "overall" ? "monthly" : nearLimit.category;
    insights.push({
      id: "near-budget",
      title: `Approaching ${label} limit`,
      description: `You've used ${nearLimit.percent}% of your ${label} budget (${sym}${nearLimit.remaining.toFixed(0)} left).`,
      tone: "warning",
      prompt: `I've used ${nearLimit.percent}% of my ${label} budget. What should I watch out for?`,
    });
  }

  // 2. Largest expense category
  if (summary.expenseBreakdown.length > 0) {
    const top = summary.expenseBreakdown[0];
    insights.push({
      id: "top-category",
      title: `Top spend: ${top.category}`,
      description: `${top.category} makes up ${top.percentage}% (${sym}${top.amount.toFixed(0)}) of your monthly expenses.`,
      tone: "info",
      prompt: `My largest expense is ${top.category} at ${sym}${top.amount.toFixed(0)}. Can I optimize it?`,
    });
  }

  // 3. Subscriptions check
  const subs = summary.expenseBreakdown.find((c) => c.category === "subscriptions");
  if (subs && subs.amount > 0) {
    insights.push({
      id: "subscriptions",
      title: "Recurring subscriptions",
      description: `You're allocating ${sym}${subs.amount.toFixed(0)}/mo to subscriptions.`,
      tone: "info",
      prompt: "How much am I spending on subscriptions and where can I trim?",
    });
  }

  // 4. Cashflow / savings room
  if (summary.totalMonthlyIncome > 0) {
    if (summary.availableBalance > 0) {
      insights.push({
        id: "positive-cashflow",
        title: "Surplus available to save",
        description: `You have ${sym}${summary.availableBalance.toFixed(0)} remaining after recorded monthly expenses.`,
        tone: "positive",
        prompt: `I have ${sym}${summary.availableBalance.toFixed(0)} left this month. How much should I save?`,
      });
    } else if (summary.availableBalance < 0) {
      insights.push({
        id: "negative-cashflow",
        title: "Spending exceeds income",
        description: `Expenses are ${sym}${Math.abs(summary.availableBalance).toFixed(0)} higher than your monthly income.`,
        tone: "warning",
        prompt: "Am I spending more than I earn, and what should I cut back first?",
      });
    }
  }

  // 5. Savings goals encouragement
  if (summary.savingsGoals.length > 0) {
    const bestGoal = [...summary.savingsGoals].sort(
      (a, b) => b.currentAmount / (b.targetAmount || 1) - a.currentAmount / (a.targetAmount || 1),
    )[0];
    const pct =
      bestGoal.targetAmount > 0
        ? Math.round((bestGoal.currentAmount / bestGoal.targetAmount) * 100)
        : 0;
    insights.push({
      id: "goal-progress",
      title: `${bestGoal.title}: ${pct}% funded`,
      description: `${sym}${bestGoal.currentAmount.toFixed(0)} saved toward your ${sym}${bestGoal.targetAmount.toFixed(0)} target.`,
      tone: pct >= 50 ? "positive" : "info",
      prompt: `How can I reach my "${bestGoal.title}" savings goal faster?`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "get-started",
      title: "Build your financial picture",
      description: "Log a few expenses or upload a bank statement to unlock tailored insights.",
      tone: "info",
      prompt: "Help me set up a simple monthly budget plan.",
    });
  }

  return insights.slice(0, 4);
}

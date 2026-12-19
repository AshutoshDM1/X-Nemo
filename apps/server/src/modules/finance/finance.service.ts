import {
  and,
  budgets,
  db,
  eq,
  type FinancialProfile,
  financialProfiles,
  incomes,
  type MonthlyExpensesMap,
  transactions,
} from "../../db/index.js";
import type {
  CompleteOnboardingInput,
  UpdateOnboardingInput,
  UpdateProfileInput,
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

export async function saveOnboardingProgress(
  userId: string,
  input: UpdateOnboardingInput,
): Promise<FinancialProfile> {
  const existing = await getOrCreateFinancialProfile(userId);

  const [updated] = await db
    .update(financialProfiles)
    .set({
      ...buildProfileUpdates(input, existing),
      ...(input.onboardingStep !== undefined ? { onboardingStep: input.onboardingStep } : {}),
    })
    .where(eq(financialProfiles.userId, userId))
    .returning();

  return updated;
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
          description: `Estimated ${EXPENSE_CATEGORY_LABELS[category] ?? category}`,
          date: now,
          isEstimated: true,
          source: "onboarding",
        });
      }
    }

    if (totalEstimatedExpenses > 0) {
      const [existingOverallBudget] = await tx
        .select()
        .from(budgets)
        .where(and(eq(budgets.userId, userId), eq(budgets.category, "overall")));

      if (!existingOverallBudget) {
        await tx.insert(budgets).values({
          userId,
          category: "overall",
          monthlyLimit: totalEstimatedExpenses,
        });
      }
    }

    return updatedProfile;
  });
}

export async function updateFinancialProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<FinancialProfile> {
  const existing = await getOrCreateFinancialProfile(userId);

  const [updated] = await db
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

  return updated;
}

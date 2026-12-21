import { apiJson } from "@/lib/api-client";
import type { AppNotification } from "@/modules/notifications";

export type IncomeRecord = {
  id: string;
  userId: string;
  source: string;
  amount: number;
  frequency: string;
  isEstimated: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TransactionRecord = {
  id: string;
  userId: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
  isEstimated: boolean;
  source: "manual" | "statement" | "onboarding";
  createdAt: string;
  updatedAt: string;
};

export type BudgetRecord = {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  createdAt: string;
  updatedAt: string;
};

export type BudgetStatusItem = {
  id: string;
  category: string;
  monthlyLimit: number;
  spent: number;
  remaining: number;
  percent: number;
  isOverBudget: boolean;
};

export type SavingsGoalRecord = {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ExpenseBreakdownItem = {
  category: string;
  amount: number;
  percentage: number;
};

export type FinanceSummary = {
  month: string;
  currency: string;
  dataMode: "actual" | "estimated" | "mixed";
  totalMonthlyIncome: number;
  totalMonthlyExpenses: number;
  availableBalance: number;
  currentSavings: number;
  existingDebt: number;
  monthlyDebtRepayment: number;
  expenseBreakdown: ExpenseBreakdownItem[];
  majorExpenses?: Record<string, number>;
  budgetStatus: BudgetStatusItem[];
  savingsGoals: SavingsGoalRecord[];
  recentTransactions: TransactionRecord[];
};

export async function getFinanceSummary(month?: string): Promise<FinanceSummary> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : "";
  return apiJson<FinanceSummary>(`/api/v1/finance/summary${qs}`);
}

export async function listIncomes(): Promise<IncomeRecord[]> {
  const data = await apiJson<{ incomes: IncomeRecord[] }>("/api/v1/finance/incomes");
  return data.incomes;
}

export async function createIncome(payload: {
  source: string;
  amount: number;
  frequency: string;
}): Promise<IncomeRecord> {
  const data = await apiJson<{ income: IncomeRecord }>("/api/v1/finance/incomes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.income;
}

export async function updateIncome(
  id: string,
  payload: Partial<{ source: string; amount: number; frequency: string }>,
): Promise<IncomeRecord> {
  const data = await apiJson<{ income: IncomeRecord }>(
    `/api/v1/finance/incomes/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return data.income;
}

export async function deleteIncome(id: string): Promise<void> {
  await apiJson(`/api/v1/finance/incomes/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function listTransactions(params?: {
  type?: "all" | "income" | "expense";
  category?: string;
  period?: "this_month" | "last_month" | "all";
}): Promise<TransactionRecord[]> {
  const search = new URLSearchParams();
  if (params?.type) search.set("type", params.type);
  if (params?.category) search.set("category", params.category);
  if (params?.period) search.set("period", params.period);
  const qs = search.toString();
  const data = await apiJson<{ transactions: TransactionRecord[] }>(
    `/api/v1/finance/transactions${qs ? `?${qs}` : ""}`,
  );
  return data.transactions;
}

export type BudgetAlert = {
  category: string;
  percent: number;
  isOverBudget: boolean;
};

export async function createTransaction(payload: {
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date?: string;
}): Promise<{
  transaction: TransactionRecord;
  budgetAlert: BudgetAlert | null;
  generatedNotifications?: AppNotification[];
}> {
  return apiJson<{
    transaction: TransactionRecord;
    budgetAlert: BudgetAlert | null;
    generatedNotifications?: AppNotification[];
  }>("/api/v1/finance/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateTransaction(
  id: string,
  payload: Partial<{
    type: "income" | "expense";
    amount: number;
    category: string;
    description: string;
    date: string;
  }>,
): Promise<TransactionRecord> {
  const data = await apiJson<{ transaction: TransactionRecord }>(
    `/api/v1/finance/transactions/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return data.transaction;
}

export async function deleteTransaction(id: string): Promise<void> {
  await apiJson(`/api/v1/finance/transactions/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function upsertBudget(payload: {
  category: string;
  monthlyLimit: number;
}): Promise<BudgetRecord> {
  const data = await apiJson<{ budget: BudgetRecord }>("/api/v1/finance/budgets", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.budget;
}

export async function deleteBudget(id: string): Promise<void> {
  await apiJson(`/api/v1/finance/budgets/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function createGoal(payload: {
  title: string;
  targetAmount: number;
  currentAmount?: number;
  targetDate?: string | null;
}): Promise<SavingsGoalRecord> {
  const data = await apiJson<{ goal: SavingsGoalRecord }>("/api/v1/finance/goals", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.goal;
}

export async function contributeGoal(id: string, amount: number): Promise<SavingsGoalRecord> {
  const data = await apiJson<{ goal: SavingsGoalRecord }>(
    `/api/v1/finance/goals/${encodeURIComponent(id)}/contribute`,
    {
      method: "POST",
      body: JSON.stringify({ amount }),
    },
  );
  return data.goal;
}

export async function deleteGoal(id: string): Promise<void> {
  await apiJson(`/api/v1/finance/goals/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export type FinancialInsight = {
  id: string;
  title: string;
  description: string;
  tone: "positive" | "warning" | "info";
  prompt: string;
};

export async function getFinancialInsights(): Promise<FinancialInsight[]> {
  const data = await apiJson<{ insights: FinancialInsight[] }>("/api/v1/finance/insights");
  return data.insights;
}

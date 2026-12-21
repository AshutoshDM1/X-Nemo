import { create } from "zustand";
import { triggerSpendingAlertNotification } from "@/lib/notifications";
import { useNotificationsStore } from "@/modules/notifications";
import { updateFinancialProfile } from "@/modules/onboarding/api/finance.api";
import {
  contributeGoal,
  createGoal,
  createIncome,
  createTransaction,
  deleteBudget,
  deleteGoal,
  deleteIncome,
  deleteTransaction,
  type FinanceSummary,
  type FinancialInsight,
  getFinanceSummary,
  getFinancialInsights,
  type IncomeRecord,
  listIncomes,
  listTransactions,
  type TransactionRecord,
  updateIncome,
  updateTransaction,
  upsertBudget,
} from "../api/finance-data.api";

type TransactionFilter = {
  type: "all" | "income" | "expense";
  period: "this_month" | "last_month" | "all";
};

type FinanceState = {
  summary: FinanceSummary | null;
  insights: FinancialInsight[];
  incomes: IncomeRecord[];
  transactions: TransactionRecord[];
  filter: TransactionFilter;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;

  refreshSummary: () => Promise<void>;
  refreshLedger: (filterOverride?: Partial<TransactionFilter>) => Promise<void>;
  refreshAll: () => Promise<void>;
  setFilter: (next: Partial<TransactionFilter>) => void;

  addIncome: (payload: { source: string; amount: number; frequency: string }) => Promise<void>;
  editIncome: (
    id: string,
    payload: Partial<{ source: string; amount: number; frequency: string }>,
  ) => Promise<void>;
  removeIncome: (id: string) => Promise<void>;

  addTransaction: (payload: {
    type: "income" | "expense";
    amount: number;
    category: string;
    description: string;
    date?: string;
  }) => Promise<void>;
  editTransaction: (
    id: string,
    payload: Partial<{
      type: "income" | "expense";
      amount: number;
      category: string;
      description: string;
      date: string;
    }>,
  ) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;

  saveBudget: (payload: { category: string; monthlyLimit: number }) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;

  saveMajorExpenses: (monthlyExpenses: Record<string, number>) => Promise<void>;

  addGoal: (payload: {
    title: string;
    targetAmount: number;
    currentAmount?: number;
  }) => Promise<void>;
  addGoalContribution: (id: string, amount: number) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
};

export const useFinanceStore = create<FinanceState>((set, get) => ({
  summary: null,
  insights: [],
  incomes: [],
  transactions: [],
  filter: { type: "all", period: "this_month" },
  isLoading: false,
  isMutating: false,
  error: null,

  refreshSummary: async () => {
    set({ isLoading: true, error: null });
    try {
      const [summary, insights] = await Promise.all([
        getFinanceSummary(),
        getFinancialInsights().catch(() => [] as FinancialInsight[]),
      ]);
      set({ summary, insights, isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : "Failed to load financial summary",
      });
    }
  },

  refreshLedger: async (filterOverride) => {
    const nextFilter = { ...get().filter, ...filterOverride };
    set({ filter: nextFilter, isLoading: true, error: null });
    try {
      const [transactions, incomes] = await Promise.all([
        listTransactions(nextFilter),
        listIncomes(),
      ]);
      set({ transactions, incomes, isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : "Failed to load ledger",
      });
    }
  },

  refreshAll: async () => {
    const { filter } = get();
    set({ isLoading: true, error: null });
    try {
      const [summary, transactions, incomes] = await Promise.all([
        getFinanceSummary(),
        listTransactions(filter),
        listIncomes(),
      ]);
      set({ summary, transactions, incomes, isLoading: false });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : "Failed to load financial data",
      });
    }
  },

  setFilter: (next) => {
    void get().refreshLedger(next);
  },

  addIncome: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      await createIncome(payload);
      await get().refreshAll();
    } finally {
      set({ isMutating: false });
    }
  },

  editIncome: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      await updateIncome(id, payload);
      await get().refreshAll();
    } finally {
      set({ isMutating: false });
    }
  },

  removeIncome: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteIncome(id);
      await get().refreshAll();
    } finally {
      set({ isMutating: false });
    }
  },

  addTransaction: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const { budgetAlert, generatedNotifications } = await createTransaction(payload);
      if (generatedNotifications && generatedNotifications.length > 0) {
        useNotificationsStore.getState().enqueuePopups(generatedNotifications);
      } else if (budgetAlert) {
        void triggerSpendingAlertNotification(budgetAlert);
      }
      await get().refreshAll();
    } finally {
      set({ isMutating: false });
    }
  },

  editTransaction: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      await updateTransaction(id, payload);
      await get().refreshAll();
      void useNotificationsStore.getState().refreshNotifications({ popupNew: true });
    } finally {
      set({ isMutating: false });
    }
  },

  removeTransaction: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteTransaction(id);
      await get().refreshAll();
    } finally {
      set({ isMutating: false });
    }
  },

  saveBudget: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      await upsertBudget(payload);
      await get().refreshSummary();
    } finally {
      set({ isMutating: false });
    }
  },

  removeBudget: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteBudget(id);
      await get().refreshSummary();
    } finally {
      set({ isMutating: false });
    }
  },

  addGoal: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      await createGoal(payload);
      await get().refreshSummary();
    } finally {
      set({ isMutating: false });
    }
  },

  addGoalContribution: async (id, amount) => {
    set({ isMutating: true, error: null });
    try {
      await contributeGoal(id, amount);
      await get().refreshSummary();
      void useNotificationsStore.getState().refreshNotifications({ popupNew: true });
    } finally {
      set({ isMutating: false });
    }
  },

  removeGoal: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteGoal(id);
      await get().refreshSummary();
    } finally {
      set({ isMutating: false });
    }
  },

  saveMajorExpenses: async (monthlyExpenses) => {
    set({ isMutating: true, error: null });
    try {
      await updateFinancialProfile({ monthlyExpenses });
      await get().refreshSummary();
    } finally {
      set({ isMutating: false });
    }
  },
}));

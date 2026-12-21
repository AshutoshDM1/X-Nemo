import { useFocusEffect, useRouter } from "expo-router";
import { Button, Dialog, Tabs } from "heroui-native";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus } from "reicon-react-native";
import { type TransactionRecord, useFinanceStore } from "@/modules/finance";
import { BudgetsTabView } from "../components/budgets-tab-view";
import {
  BudgetModal,
  GoalModal,
  IncomeModal,
  MajorExpenseModal,
  TransactionModal,
} from "../components/finance-modals";
import { GoalsTabView } from "../components/goals-tab-view";
import { TransactionsTabView } from "../components/transactions-tab-view";

type HubTab = "transactions" | "budgets" | "goals";

type PendingDelete =
  | { kind: "transaction"; id: string; label: string }
  | { kind: "income"; id: string; label: string }
  | { kind: "majorExpense"; category: string; label: string }
  | { kind: "budget"; id: string; label: string }
  | { kind: "goal"; id: string; label: string };

const HUB_TABS: ReadonlyArray<{ id: HubTab; label: string }> = [
  { id: "transactions", label: "Transactions" },
  { id: "budgets", label: "Budgets" },
  { id: "goals", label: "Goals" },
];

export function TransactionsScreen() {
  const router = useRouter();
  const {
    summary,
    incomes,
    transactions,
    filter,
    isLoading,
    isMutating,
    refreshAll,
    setFilter,
    addIncome,
    removeIncome,
    addTransaction,
    editTransaction,
    removeTransaction,
    saveBudget,
    removeBudget,
    saveMajorExpenses,
    addGoal,
    addGoalContribution,
    removeGoal,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<HubTab>("transactions");
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [majorExpenseModalOpen, setMajorExpenseModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshAll();
    }, [refreshAll]),
  );

  const currency = summary?.currency ?? "USD";

  const handlePrimaryAdd = () => {
    if (activeTab === "transactions") {
      setEditingTx(null);
      setTxModalOpen(true);
    } else if (activeTab === "budgets") {
      setBudgetModalOpen(true);
    } else {
      setGoalModalOpen(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      if (pendingDelete.kind === "transaction") {
        await removeTransaction(pendingDelete.id);
      } else if (pendingDelete.kind === "income") {
        await removeIncome(pendingDelete.id);
      } else if (pendingDelete.kind === "majorExpense") {
        const next = { ...(summary?.majorExpenses ?? {}) };
        next[pendingDelete.category] = 0;
        await saveMajorExpenses(next);
      } else if (pendingDelete.kind === "budget") {
        await removeBudget(pendingDelete.id);
      } else {
        await removeGoal(pendingDelete.id);
      }
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 18, paddingTop: 8, paddingBottom: 164 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refreshAll} />}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between pt-1">
          <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
            Money Manager
          </Text>

          <Button
            variant="primary"
            size="sm"
            onPress={handlePrimaryAdd}
            className="h-9 rounded-full bg-[#111827] px-3.5"
          >
            <Plus size={15} color="#FFFFFF" />
            <Button.Label className="font-sans text-[12px] font-semibold text-white">
              Add
            </Button.Label>
          </Button>
        </View>

        {/* HeroUI Animated Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as HubTab)}
          variant="primary"
        >
          <Tabs.List className="w-full rounded-full bg-[#F5F5F7] p-1">
            <Tabs.Indicator
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-full bg-[#111827] shadow-none"
            />
            {HUB_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Tabs.Trigger
                  key={tab.id}
                  value={tab.id}
                  className="flex-1 items-center justify-center rounded-full px-1.5 py-2"
                >
                  <Tabs.Label
                    numberOfLines={1}
                    className={`font-sans text-[12.5px] font-semibold ${
                      active ? "text-white" : "text-[#4B5563]"
                    }`}
                  >
                    {tab.label}
                  </Tabs.Label>
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>
        </Tabs>

        {activeTab === "transactions" ? (
          <TransactionsTabView
            currency={currency}
            summary={summary}
            transactions={transactions}
            incomes={incomes}
            filter={filter}
            isLoading={isLoading}
            onFilterChange={setFilter}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setTxModalOpen(true);
            }}
            onRemoveTransaction={(id) => {
              const tx = transactions.find((t) => t.id === id);
              const label = tx
                ? tx.isEstimated
                  ? tx.description.replace(/^Estimated\s+/i, "")
                  : tx.description
                : "this transaction";
              setPendingDelete({ kind: "transaction", id, label });
            }}
            onOpenAddIncome={() => setIncomeModalOpen(true)}
            onRemoveIncome={(id) => {
              const inc = incomes.find((i) => i.id === id);
              setPendingDelete({
                kind: "income",
                id,
                label: inc?.source ?? "this income source",
              });
            }}
            onOpenAddMajorExpense={() => setMajorExpenseModalOpen(true)}
            onRemoveMajorExpense={(cat) =>
              setPendingDelete({ kind: "majorExpense", category: cat, label: cat })
            }
            onOpenImportStatement={() => router.push("/onboarding/statement")}
          />
        ) : null}

        {activeTab === "budgets" ? (
          <BudgetsTabView
            currency={currency}
            summary={summary}
            onOpenSetBudget={() => setBudgetModalOpen(true)}
            onRemoveBudget={(id) => {
              const budget = summary?.budgetStatus.find((b) => b.id === id);
              const label =
                budget?.category === "overall"
                  ? "overall budget"
                  : `${budget?.category ?? "this"} budget`;
              setPendingDelete({ kind: "budget", id, label });
            }}
          />
        ) : null}

        {activeTab === "goals" ? (
          <GoalsTabView
            currency={currency}
            summary={summary}
            isMutating={isMutating}
            onOpenNewGoal={() => setGoalModalOpen(true)}
            onContributeGoal={(goalId, amt) => void addGoalContribution(goalId, amt)}
            onRemoveGoal={(goalId) => {
              const goal = summary?.savingsGoals.find((g) => g.id === goalId);
              setPendingDelete({ kind: "goal", id: goalId, label: goal?.title ?? "this goal" });
            }}
          />
        ) : null}
      </ScrollView>

      {/* HeroUI Dialogs */}
      <TransactionModal
        visible={txModalOpen}
        initial={editingTx}
        isSaving={isMutating}
        onClose={() => setTxModalOpen(false)}
        onSubmit={async (payload) => {
          if (editingTx) {
            await editTransaction(editingTx.id, payload);
          } else {
            await addTransaction(payload);
          }
        }}
      />

      <IncomeModal
        visible={incomeModalOpen}
        isSaving={isMutating}
        onClose={() => setIncomeModalOpen(false)}
        onSubmit={addIncome}
      />

      <BudgetModal
        visible={budgetModalOpen}
        isSaving={isMutating}
        onClose={() => setBudgetModalOpen(false)}
        onSubmit={saveBudget}
      />

      <GoalModal
        visible={goalModalOpen}
        isSaving={isMutating}
        onClose={() => setGoalModalOpen(false)}
        onSubmit={addGoal}
      />

      <MajorExpenseModal
        visible={majorExpenseModalOpen}
        isSaving={isMutating}
        onClose={() => setMajorExpenseModalOpen(false)}
        onSubmit={async ({ category, amount }) => {
          const next = { ...(summary?.majorExpenses ?? {}), [category]: amount };
          await saveMajorExpenses(next);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDelete(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Delete Item?
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <Dialog.Description className="font-sans text-[13px] leading-5 text-[#4B5563]">
                Delete "{pendingDelete?.label}"? This cannot be undone.
              </Dialog.Description>

              <View className="flex-row gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  isDisabled={isDeleting}
                  onPress={() => setPendingDelete(null)}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Cancel
                  </Button.Label>
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  isDisabled={isDeleting}
                  onPress={() => void handleConfirmDelete()}
                  className="h-11 flex-1 rounded-full bg-[#EB3B3B]"
                >
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-white"
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </Button.Label>
                </Button>
              </View>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}

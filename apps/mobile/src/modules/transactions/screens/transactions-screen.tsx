import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Button, Card, Chip, Separator, Spinner } from "heroui-native";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowDownLeft, ArrowUpRight, FileText, Plus, Trash9 } from "reicon-react-native";
import { type TransactionRecord, useFinanceStore } from "@/modules/finance";
import {
  BudgetModal,
  GoalModal,
  IncomeModal,
  TransactionModal,
} from "../components/finance-modals";

type HubTab = "transactions" | "budgets" | "goals";

function formatMoney(amount: number, currency = "USD"): string {
  const symbol =
    currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  return `${symbol}${Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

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
    addGoal,
    addGoalContribution,
    removeGoal,
  } = useFinanceStore();

  const [activeTab, setActiveTab] = useState<HubTab>("transactions");
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 104 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refreshAll} />}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="font-sans text-[22px] font-bold text-[#111827]">Money Manager</Text>
            <Text className="font-sans text-[13px] text-[#6B7280]">
              Cashflow, budgets & savings goals
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onPress={() => router.push("/onboarding/statement" as Href)}
              className="h-9 rounded-full border-[#E5E7EB] bg-white px-3"
            >
              <FileText size={14} color="#0047FF" />
              <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                PDF
              </Button.Label>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onPress={handlePrimaryAdd}
              className="h-9 rounded-full bg-[#0047FF] px-3.5"
            >
              <Plus size={15} color="#FFFFFF" />
              <Button.Label className="font-sans text-[12px] font-semibold text-white">
                Add
              </Button.Label>
            </Button>
          </View>
        </View>

        {/* Segmented Control */}
        <View className="flex-row rounded-2xl border border-[#E5E7EB] bg-white p-1">
          {(
            [
              { id: "transactions", label: "Transactions" },
              { id: "budgets", label: "Budgets" },
              { id: "goals", label: "Goals" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable key={tab.id} onPress={() => setActiveTab(tab.id)} className="flex-1">
                <View
                  className={`items-center rounded-xl py-2 ${
                    active ? "bg-[#0047FF]" : "bg-transparent"
                  }`}
                >
                  <Text
                    className={`font-sans text-[13px] font-semibold ${
                      active ? "text-white" : "text-[#4B5563]"
                    }`}
                  >
                    {tab.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* TAB 1: TRANSACTIONS & INCOME */}
        {activeTab === "transactions" ? (
          <>
            <View className="flex-row gap-3">
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
              >
                <Card.Body className="gap-1 p-3.5">
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-[#D1FAE5]">
                    <ArrowDownLeft size={14} color="#059669" />
                  </View>
                  <Text className="font-sans mt-1 text-[11px] text-[#6B7280]">Monthly Income</Text>
                  <Text className="font-sans text-[17px] font-bold text-[#111827]">
                    {formatMoney(summary?.totalMonthlyIncome ?? 0, currency)}
                  </Text>
                </Card.Body>
              </Card>

              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
              >
                <Card.Body className="gap-1 p-3.5">
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-[#FEE2E2]">
                    <ArrowUpRight size={14} color="#DC2626" />
                  </View>
                  <Text className="font-sans mt-1 text-[11px] text-[#6B7280]">
                    Monthly Expenses
                  </Text>
                  <Text className="font-sans text-[17px] font-bold text-[#111827]">
                    {formatMoney(summary?.totalMonthlyExpenses ?? 0, currency)}
                  </Text>
                </Card.Body>
              </Card>
            </View>

            {/* Filter Chips */}
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <View className="flex-row gap-1.5">
                {(["all", "expense", "income"] as const).map((t) => {
                  const active = filter.type === t;
                  return (
                    <Pressable key={t} onPress={() => setFilter({ type: t })}>
                      <Chip
                        size="sm"
                        variant={active ? "primary" : "soft"}
                        className={`rounded-full px-3 py-1 ${
                          active ? "bg-[#111827]" : "bg-[#E5E7EB]/70"
                        }`}
                      >
                        <Chip.Label
                          className={`font-sans text-[11px] font-semibold capitalize ${
                            active ? "text-white" : "text-[#374151]"
                          }`}
                        >
                          {t}
                        </Chip.Label>
                      </Chip>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row gap-1.5">
                {(
                  [
                    { id: "this_month", label: "This Month" },
                    { id: "all", label: "All Time" },
                  ] as const
                ).map((p) => {
                  const active = filter.period === p.id;
                  return (
                    <Pressable key={p.id} onPress={() => setFilter({ period: p.id })}>
                      <Chip
                        size="sm"
                        variant={active ? "primary" : "soft"}
                        className={`rounded-full px-3 py-1 ${
                          active ? "bg-[#0047FF]" : "bg-[#E5E7EB]/70"
                        }`}
                      >
                        <Chip.Label
                          className={`font-sans text-[11px] font-semibold ${
                            active ? "text-white" : "text-[#374151]"
                          }`}
                        >
                          {p.label}
                        </Chip.Label>
                      </Chip>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Transactions List */}
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3 p-4">
                <Text className="font-sans text-[14px] font-bold text-[#111827]">
                  Transactions ({transactions.length})
                </Text>

                {isLoading && transactions.length === 0 ? (
                  <View className="items-center py-6">
                    <Spinner size="md" />
                  </View>
                ) : transactions.length === 0 ? (
                  <Text className="font-sans py-4 text-center text-[13px] text-[#6B7280]">
                    No transactions match this filter. Tap + Add or import a PDF statement.
                  </Text>
                ) : (
                  transactions.map((tx, idx) => (
                    <View key={tx.id} className="gap-2.5">
                      {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                      <Pressable
                        onPress={() => {
                          setEditingTx(tx);
                          setTxModalOpen(true);
                        }}
                        className="flex-row items-center justify-between gap-2"
                      >
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5">
                            <Text
                              numberOfLines={1}
                              className="font-sans text-[14px] font-semibold text-[#111827]"
                            >
                              {tx.description}
                            </Text>
                            {tx.isEstimated ? (
                              <Chip
                                size="sm"
                                variant="soft"
                                className="rounded-full bg-[#F3F4F6] px-1.5 py-0"
                              >
                                <Chip.Label className="font-sans text-[9px] text-[#6B7280]">
                                  Est.
                                </Chip.Label>
                              </Chip>
                            ) : null}
                          </View>
                          <Text className="font-sans text-[11px] capitalize text-[#9CA3AF]">
                            {tx.category} · {new Date(tx.date).toLocaleDateString()}
                          </Text>
                        </View>

                        <Text
                          className={`font-sans text-[14px] font-bold ${
                            tx.type === "income" ? "text-[#10B981]" : "text-[#EF4444]"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatMoney(tx.amount, currency)}
                        </Text>

                        <Pressable
                          onPress={() => void removeTransaction(tx.id)}
                          hitSlop={8}
                          className="pl-1"
                        >
                          <Trash9 size={15} color="#9CA3AF" />
                        </Pressable>
                      </Pressable>
                    </View>
                  ))
                )}
              </Card.Body>
            </Card>

            {/* Recurring Income Sources */}
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3 p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[14px] font-bold text-[#111827]">
                    Income Sources ({incomes.length})
                  </Text>
                  <Pressable onPress={() => setIncomeModalOpen(true)}>
                    <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      + Add Income
                    </Text>
                  </Pressable>
                </View>

                {incomes.length === 0 ? (
                  <Text className="font-sans text-[13px] text-[#6B7280]">
                    No income sources added yet.
                  </Text>
                ) : (
                  incomes.map((inc, idx) => (
                    <View key={inc.id} className="gap-2.5">
                      {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                      <View className="flex-row items-center justify-between gap-2">
                        <View className="flex-1">
                          <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                            {inc.source}
                          </Text>
                          <Text className="font-sans text-[11px] capitalize text-[#9CA3AF]">
                            {inc.frequency}
                            {inc.isEstimated ? " · Estimated" : ""}
                          </Text>
                        </View>
                        <Text className="font-sans text-[14px] font-bold text-[#10B981]">
                          {formatMoney(inc.amount, currency)}
                        </Text>
                        <Pressable onPress={() => void removeIncome(inc.id)} hitSlop={8}>
                          <Trash9 size={15} color="#9CA3AF" />
                        </Pressable>
                      </View>
                    </View>
                  ))
                )}
              </Card.Body>
            </Card>
          </>
        ) : null}

        {/* TAB 2: BUDGETS */}
        {activeTab === "budgets" ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-4 p-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] font-bold text-[#111827]">
                  Monthly Budgets
                </Text>
                <Pressable onPress={() => setBudgetModalOpen(true)}>
                  <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                    + Set Budget
                  </Text>
                </Pressable>
              </View>

              {!summary || summary.budgetStatus.length === 0 ? (
                <Text className="font-sans py-4 text-center text-[13px] text-[#6B7280]">
                  No budgets configured yet. Tap + Set Budget to set an overall or category limit.
                </Text>
              ) : (
                summary.budgetStatus.map((b, idx) => (
                  <View key={b.id} className="gap-2">
                    {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[14px] font-semibold capitalize text-[#111827]">
                        {b.category === "overall" ? "Overall Monthly Budget" : b.category}
                      </Text>
                      <Pressable onPress={() => void removeBudget(b.id)} hitSlop={8}>
                        <Trash9 size={15} color="#9CA3AF" />
                      </Pressable>
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[12px] text-[#4B5563]">
                        {formatMoney(b.spent, currency)} / {formatMoney(b.monthlyLimit, currency)}
                      </Text>
                      <Text
                        className={`font-sans text-[12px] font-semibold ${
                          b.isOverBudget ? "text-[#DC2626]" : "text-[#059669]"
                        }`}
                      >
                        {b.remaining >= 0
                          ? `${formatMoney(b.remaining, currency)} left`
                          : `${formatMoney(Math.abs(b.remaining), currency)} over`}
                      </Text>
                    </View>
                    <View className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                      <View
                        style={{
                          width: `${Math.min(b.percent, 100)}%`,
                          backgroundColor: b.isOverBudget
                            ? "#EF4444"
                            : b.percent >= 80
                              ? "#F59E0B"
                              : "#0047FF",
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>
                ))
              )}
            </Card.Body>
          </Card>
        ) : null}

        {/* TAB 3: SAVINGS GOALS */}
        {activeTab === "goals" ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-4 p-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] font-bold text-[#111827]">
                  Savings Goals
                </Text>
                <Pressable onPress={() => setGoalModalOpen(true)}>
                  <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                    + New Goal
                  </Text>
                </Pressable>
              </View>

              {!summary || summary.savingsGoals.length === 0 ? (
                <Text className="font-sans py-4 text-center text-[13px] text-[#6B7280]">
                  No savings goals yet. Tap + New Goal to start saving toward a target.
                </Text>
              ) : (
                summary.savingsGoals.map((goal, idx) => {
                  const pct =
                    goal.targetAmount > 0
                      ? Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100)
                      : 0;
                  return (
                    <View key={goal.id} className="gap-2.5">
                      {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                      <View className="flex-row items-center justify-between">
                        <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                          {goal.title}
                        </Text>
                        <Pressable onPress={() => void removeGoal(goal.id)} hitSlop={8}>
                          <Trash9 size={15} color="#9CA3AF" />
                        </Pressable>
                      </View>
                      <View className="flex-row items-center justify-between">
                        <Text className="font-sans text-[12px] text-[#4B5563]">
                          {formatMoney(goal.currentAmount, currency)} of{" "}
                          {formatMoney(goal.targetAmount, currency)}
                        </Text>
                        <Text className="font-sans text-[12px] font-semibold text-[#059669]">
                          {pct}%
                        </Text>
                      </View>
                      <View className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <View
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#10B981]"
                        />
                      </View>
                      <View className="flex-row gap-2 pt-0.5">
                        {[25, 50, 100].map((amt) => (
                          <Button
                            key={amt}
                            variant="outline"
                            size="sm"
                            isDisabled={isMutating}
                            onPress={() => void addGoalContribution(goal.id, amt)}
                            className="h-8 rounded-full border-[#E5E7EB] bg-[#F8FAFC] px-3"
                          >
                            <Button.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                              +{formatMoney(amt, currency).replace(".00", "")}
                            </Button.Label>
                          </Button>
                        ))}
                      </View>
                    </View>
                  );
                })
              )}
            </Card.Body>
          </Card>
        ) : null}
      </ScrollView>

      {/* Modals */}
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
    </SafeAreaView>
  );
}

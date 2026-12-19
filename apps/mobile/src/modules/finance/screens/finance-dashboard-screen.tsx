import { useFocusEffect, useRouter } from "expo-router";
import { Avatar, Button, Card, Chip, Separator, Spinner } from "heroui-native";
import { useCallback } from "react";
import { RefreshControl, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowDownLeft, ArrowUpRight, FaceScanCircle, Plus } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { BrandLockup, useAuth } from "@/modules/auth";
import { useFinanceStore } from "../store/finance.store";

const CATEGORY_COLORS = ["#0047FF", "#4F46E5", "#059669", "#D97706", "#DB2777", "#7C3AED"];

function formatMoney(amount: number, currency = "USD"): string {
  const symbol =
    currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  const abs = Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${abs}` : `${symbol}${abs}`;
}

function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function FinanceDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { summary, insights, isLoading, refreshSummary } = useFinanceStore();

  useFocusEffect(
    useCallback(() => {
      void refreshSummary();
    }, [refreshSummary]),
  );

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Your";
  const currency = summary?.currency ?? "USD";

  const overallBudget = summary?.budgetStatus.find((b) => b.category === "overall");
  const isOverAnyBudget = summary?.budgetStatus.some((b) => b.isOverBudget) ?? false;

  const mascotState: MascotState =
    !summary || (summary.availableBalance >= 0 && !isOverAnyBudget) ? "happy" : "surprised";

  const nemoBannerText = isOverAnyBudget
    ? "You've crossed a monthly budget limit. Tap to ask Nemo how to rebalance."
    : summary && summary.availableBalance > 0
      ? `You have ${formatMoney(summary.availableBalance, currency)} left this month. Ask Nemo how to allocate it!`
      : "Ask Nemo AI to review your spending, budgets, and savings goals in real time.";

  const dataModeLabel =
    summary?.dataMode === "actual"
      ? "Actual Data"
      : summary?.dataMode === "estimated"
        ? "Estimated"
        : "Actual + Est.";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 104 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading && Boolean(summary)} onRefresh={refreshSummary} />
        }
      >
        {/* Top Bar */}
        <View className="flex-row items-center justify-between px-5 pt-2 pb-4">
          <View className="flex-row items-center gap-2">
            <BrandLockup size="md" />
            <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
              Nemo
            </Text>
          </View>

          <Button
            variant="primary"
            size="sm"
            onPress={() => router.push("/ai")}
            accessibilityLabel="Ask AI"
            className="h-9 rounded-full bg-[#0047FF] px-3.5"
          >
            <FaceScanCircle size={17} color="#FFFFFF" weight="Filled" />
            <Button.Label className="font-sans text-[13px] font-semibold text-white">
              Ask AI
            </Button.Label>
          </Button>
        </View>

        {isLoading && !summary ? (
          <View className="items-center justify-center py-20">
            <Spinner size="lg" />
            <Text className="font-sans mt-3 text-[13px] text-[#6B7280]">
              Loading your financial overview...
            </Text>
          </View>
        ) : (
          <>
            {/* Hero Financial Position */}
            <View className="items-center px-5 pt-1 pb-5">
              <View className="flex-row items-center gap-2">
                <Text className="font-sans text-[13px] font-medium text-[#6B7280]">
                  {`${firstName}'s available balance`}
                </Text>
                <Chip
                  size="sm"
                  variant="soft"
                  className={`rounded-full px-2.5 py-0.5 ${
                    summary?.dataMode === "actual" ? "bg-[#D1FAE5]" : "bg-[#EEF2FF]"
                  }`}
                >
                  <Chip.Label
                    className={`font-sans text-[10px] font-semibold ${
                      summary?.dataMode === "actual" ? "text-[#059669]" : "text-[#0047FF]"
                    }`}
                  >
                    {dataModeLabel}
                  </Chip.Label>
                </Chip>
              </View>

              <Text
                className={`font-sans mt-1.5 text-[38px] font-bold tracking-tight ${
                  (summary?.availableBalance ?? 0) < 0 ? "text-[#DC2626]" : "text-[#111827]"
                }`}
              >
                {formatMoney(summary?.availableBalance ?? 0, currency)}
              </Text>

              <Chip
                size="sm"
                variant="soft"
                className="mt-2 rounded-full bg-[#E5E7EB]/70 px-3 py-1"
              >
                <Chip.Label className="font-sans text-[12px] font-medium text-[#4B5563]">
                  Savings {formatMoney(summary?.currentSavings ?? 0, currency)}
                  {summary?.existingDebt
                    ? ` · Debt ${formatMoney(summary.existingDebt, currency)}`
                    : ""}
                </Chip.Label>
              </Chip>

              {/* Income vs Expenses Tiles */}
              <View className="mt-5 w-full flex-row gap-3">
                <Card
                  variant="default"
                  style={{ shadowOpacity: 0, elevation: 0 }}
                  className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
                >
                  <Card.Body className="gap-1 p-3.5">
                    <View className="flex-row items-center gap-1.5">
                      <View className="h-6 w-6 items-center justify-center rounded-full bg-[#D1FAE5]">
                        <ArrowDownLeft size={13} color="#059669" />
                      </View>
                      <Text className="font-sans text-[12px] text-[#6B7280]">Monthly Income</Text>
                    </View>
                    <Text className="font-sans mt-1 text-[18px] font-bold text-[#111827]">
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
                    <View className="flex-row items-center gap-1.5">
                      <View className="h-6 w-6 items-center justify-center rounded-full bg-[#FEE2E2]">
                        <ArrowUpRight size={13} color="#DC2626" />
                      </View>
                      <Text className="font-sans text-[12px] text-[#6B7280]">Monthly Spend</Text>
                    </View>
                    <Text className="font-sans mt-1 text-[18px] font-bold text-[#111827]">
                      {formatMoney(summary?.totalMonthlyExpenses ?? 0, currency)}
                    </Text>
                  </Card.Body>
                </Card>
              </View>

              {/* Quick Actions */}
              <View className="mt-3 w-full flex-row gap-3">
                <Button
                  variant="outline"
                  size="md"
                  onPress={() => router.push("/transactions")}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB] bg-white"
                >
                  <Plus size={16} color="#111827" />
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Log Expense
                  </Button.Label>
                </Button>

                <Button
                  variant="outline"
                  size="md"
                  onPress={() => router.push("/transactions")}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB] bg-white"
                >
                  <Plus size={16} color="#059669" />
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Add Income
                  </Button.Label>
                </Button>
              </View>
            </View>

            <View className="gap-4 px-5">
              {/* Nemo Insights Card */}
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="overflow-hidden rounded-2xl border-0 bg-[#0047FF] shadow-none"
              >
                <Card.Body className="flex-row items-center justify-between gap-3 p-4">
                  <View className="flex-1 gap-1">
                    <Text className="font-sans text-[15px] font-bold text-white">
                      Nemo Cashflow Companion
                    </Text>
                    <Text className="font-sans text-[12px] leading-4 text-[#DBEAFE]">
                      {nemoBannerText}
                    </Text>
                  </View>
                  <Mascot size={54} state={mascotState} onPress={() => router.push("/ai")} />
                </Card.Body>
              </Card>

              {/* Personalized Financial Insights */}
              {insights.length > 0 ? (
                <Card
                  variant="default"
                  style={{ shadowOpacity: 0, elevation: 0 }}
                  className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
                >
                  <Card.Body className="gap-3 p-4">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Personalized Insights
                    </Text>
                    <View className="gap-2.5">
                      {insights.map((insight) => {
                        const badgeBg =
                          insight.tone === "warning"
                            ? "bg-[#FEF2F2] border-[#FECACA]"
                            : insight.tone === "positive"
                              ? "bg-[#ECFDF5] border-[#A7F3D0]"
                              : "bg-[#EFF6FF] border-[#DBEAFE]";
                        const titleColor =
                          insight.tone === "warning"
                            ? "text-[#DC2626]"
                            : insight.tone === "positive"
                              ? "text-[#059669]"
                              : "text-[#0047FF]";
                        return (
                          <Pressable
                            key={insight.id}
                            onPress={() =>
                              router.push({
                                pathname: "/ai",
                                params: { prompt: insight.prompt },
                              })
                            }
                            className={`rounded-xl border p-3 ${badgeBg}`}
                          >
                            <View className="flex-row items-center justify-between">
                              <Text className={`font-sans text-[13px] font-bold ${titleColor}`}>
                                {insight.title}
                              </Text>
                              <Text className="font-sans text-[11px] font-semibold text-[#4B5563]">
                                Ask Nemo →
                              </Text>
                            </View>
                            <Text className="font-sans mt-1 text-[12px] leading-4 text-[#374151]">
                              {insight.description}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </Card.Body>
                </Card>
              ) : null}

              {/* Monthly Budget Progress */}
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
              >
                <Card.Body className="gap-3 p-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Monthly Budget
                    </Text>
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => router.push("/transactions")}
                      className="h-7 px-2"
                    >
                      <Button.Label className="font-sans text-[12px] font-medium text-[#0047FF]">
                        {overallBudget ? "Manage" : "Set budget"}
                      </Button.Label>
                    </Button>
                  </View>

                  {overallBudget ? (
                    <View className="gap-2">
                      <View className="flex-row items-center justify-between">
                        <Text className="font-sans text-[13px] text-[#4B5563]">
                          {formatMoney(overallBudget.spent, currency)} spent of{" "}
                          {formatMoney(overallBudget.monthlyLimit, currency)}
                        </Text>
                        <Text
                          className={`font-sans text-[12px] font-semibold ${
                            overallBudget.isOverBudget ? "text-[#DC2626]" : "text-[#059669]"
                          }`}
                        >
                          {overallBudget.percent}%
                        </Text>
                      </View>
                      <View className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <View
                          style={{
                            width: `${Math.min(overallBudget.percent, 100)}%`,
                            backgroundColor: overallBudget.isOverBudget
                              ? "#EF4444"
                              : overallBudget.percent >= 80
                                ? "#F59E0B"
                                : "#0047FF",
                          }}
                          className="h-full rounded-full"
                        />
                      </View>
                    </View>
                  ) : (
                    <Text className="font-sans text-[13px] text-[#6B7280]">
                      No monthly budget set yet. Tap Set budget to track spending limits.
                    </Text>
                  )}
                </Card.Body>
              </Card>

              {/* Expense Breakdown */}
              {summary && summary.expenseBreakdown.length > 0 ? (
                <Card
                  variant="default"
                  style={{ shadowOpacity: 0, elevation: 0 }}
                  className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
                >
                  <Card.Body className="gap-3 p-4">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Expense Breakdown
                    </Text>
                    <View className="gap-3">
                      {summary.expenseBreakdown.slice(0, 5).map((item, idx) => (
                        <View key={item.category} className="gap-1.5">
                          <View className="flex-row items-center justify-between">
                            <Text className="font-sans text-[13px] font-medium capitalize text-[#374151]">
                              {item.category}
                            </Text>
                            <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                              {formatMoney(item.amount, currency)} ({item.percentage}%)
                            </Text>
                          </View>
                          <View className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                            <View
                              style={{
                                width: `${Math.min(item.percentage, 100)}%`,
                                backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                              }}
                              className="h-full rounded-full"
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                  </Card.Body>
                </Card>
              ) : null}

              {/* Savings Goals Preview */}
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
              >
                <Card.Body className="gap-3 p-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Savings Goals
                    </Text>
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => router.push("/transactions")}
                      className="h-7 px-2"
                    >
                      <Button.Label className="font-sans text-[12px] font-medium text-[#0047FF]">
                        {summary?.savingsGoals.length ? "Manage" : "Create goal"}
                      </Button.Label>
                    </Button>
                  </View>

                  {summary && summary.savingsGoals.length > 0 ? (
                    <View className="gap-3">
                      {summary.savingsGoals.slice(0, 3).map((goal) => {
                        const pct =
                          goal.targetAmount > 0
                            ? Math.min(
                                Math.round((goal.currentAmount / goal.targetAmount) * 100),
                                100,
                              )
                            : 0;
                        return (
                          <View key={goal.id} className="gap-1.5">
                            <View className="flex-row items-center justify-between">
                              <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                                {goal.title}
                              </Text>
                              <Text className="font-sans text-[12px] font-medium text-[#4B5563]">
                                {formatMoney(goal.currentAmount, currency)} /{" "}
                                {formatMoney(goal.targetAmount, currency)}
                              </Text>
                            </View>
                            <View className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                              <View
                                style={{ width: `${pct}%` }}
                                className="h-full rounded-full bg-[#10B981]"
                              />
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <Text className="font-sans text-[13px] text-[#6B7280]">
                      Set a savings target to track your progress alongside your monthly budget.
                    </Text>
                  )}
                </Card.Body>
              </Card>

              {/* Recent Transactions */}
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
              >
                <Card.Body className="gap-3 p-4">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Recent Transactions
                    </Text>
                    <Button
                      variant="ghost"
                      size="sm"
                      onPress={() => router.push("/transactions")}
                      className="h-7 px-2"
                    >
                      <Button.Label className="font-sans text-[12px] font-medium text-[#0047FF]">
                        see more
                      </Button.Label>
                    </Button>
                  </View>

                  {summary && summary.recentTransactions.length > 0 ? (
                    <View className="gap-3">
                      {summary.recentTransactions.map((tx, idx) => {
                        const isIncome = tx.type === "income";
                        const initials = tx.category.slice(0, 2).toUpperCase();
                        return (
                          <View key={tx.id} className="gap-3">
                            {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                            <View className="flex-row items-center justify-between">
                              <View className="flex-1 flex-row items-center gap-3 pr-2">
                                <Avatar
                                  size="sm"
                                  alt={tx.description}
                                  className="h-10 w-10 border border-[#E5E7EB] bg-[#F8FAFC]"
                                >
                                  <Avatar.Fallback>
                                    <Text className="font-sans text-[12px] font-bold text-[#374151]">
                                      {initials}
                                    </Text>
                                  </Avatar.Fallback>
                                </Avatar>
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
                                        <Chip.Label className="font-sans text-[9px] font-medium text-[#6B7280]">
                                          Est.
                                        </Chip.Label>
                                      </Chip>
                                    ) : null}
                                  </View>
                                  <Text className="font-sans text-[11px] capitalize text-[#9CA3AF]">
                                    {tx.category} · {formatDateShort(tx.date)}
                                  </Text>
                                </View>
                              </View>

                              <Text
                                className={`font-sans text-[14px] font-bold ${
                                  isIncome ? "text-[#10B981]" : "text-[#EF4444]"
                                }`}
                              >
                                {isIncome ? "+" : "-"}
                                {formatMoney(tx.amount, currency)}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <Text className="font-sans text-[13px] text-[#6B7280]">
                      No transactions recorded yet. Log an expense or import a bank statement.
                    </Text>
                  )}
                </Card.Body>
              </Card>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

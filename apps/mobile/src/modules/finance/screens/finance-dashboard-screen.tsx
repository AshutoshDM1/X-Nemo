import { useFocusEffect, useRouter } from "expo-router";
import { Avatar, Button, PressableFeedback, Spinner } from "heroui-native";
import { useCallback } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Bell, Plus } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { TourCard } from "@/components/navigation/tour-coachmark";
import { useAuth } from "@/modules/auth";
import { useNotificationsStore } from "@/modules/notifications";
import { useAppTourStore } from "@/modules/onboarding/store/app-tour.store";
import { getCategoryBadge, getCurrencySymbol } from "@/modules/transactions/utils/formatters";
import { useFinanceStore } from "../store/finance.store";

const CATEGORY_COLORS = ["#F472D0", "#2563EB", "#10B981", "#FACC15", "#A855F7"];
const GOAL_COLORS = ["#10B981", "#3B82F6", "#8B5CF6"];

function ExpenseDonutChart({
  items,
  totalAmount,
  currency,
}: {
  items: { category: string; amount: number; percentage: number }[];
  totalAmount: number;
  currency: string;
}) {
  const size = 116;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const totalPct = items.reduce((sum, item) => sum + Math.max(item.percentage, 0), 0) || 100;
  const gapLength = items.length > 1 ? 6 : 0;

  let cumulativeOffset = 0;
  const segments = items.map((item, idx) => {
    const fraction = Math.max(item.percentage, 0) / totalPct;
    const rawLength = fraction * circumference;
    const dashLength = Math.max(rawLength - gapLength, 4);
    const offset = -cumulativeOffset;
    cumulativeOffset += rawLength;
    return {
      category: item.category,
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      dashLength,
      offset,
    };
  });

  const formattedTotal = formatMoney(totalAmount, currency).replace(/\.00$/, "");

  return (
    <View style={{ width: size, height: size }} className="shrink-0 items-center justify-center">
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {segments.map((seg) => (
          <Circle
            key={seg.category}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${seg.dashLength} ${circumference}`}
            strokeDashoffset={seg.offset}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </Svg>
      <View className="absolute items-center justify-center px-3">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="font-sans text-[15px] font-bold tracking-tight text-[#111827]"
        >
          {formattedTotal}
        </Text>
        <Text className="font-sans text-[10px] font-medium text-[#6B7280]">Total Spent</Text>
      </View>
    </View>
  );
}

function formatMoney(amount: number, currency = "USD"): string {
  const symbol = getCurrencySymbol(currency);
  const abs = Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${abs}` : `${symbol}${abs}`;
}

export function FinanceDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { summary, insights, isLoading, refreshSummary } = useFinanceStore();
  const { unreadCount, refreshNotifications } = useNotificationsStore();
  const tourStep = useAppTourStore((s) => s.step);
  const startIfFirstVisit = useAppTourStore((s) => s.startIfFirstVisit);
  const setTourStep = useAppTourStore((s) => s.setStep);
  const completeTour = useAppTourStore((s) => s.completeTour);

  useFocusEffect(
    useCallback(() => {
      void refreshSummary();
      void refreshNotifications();
      void startIfFirstVisit();
    }, [refreshNotifications, refreshSummary, startIfFirstVisit]),
  );

  const firstName = user?.name?.trim().split(/\s+/)[0] || "N";
  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || firstName.charAt(0).toUpperCase();
  const currency = summary?.currency ?? "USD";

  const overallBudget = summary?.budgetStatus.find((b) => b.category === "overall");
  const isOverAnyBudget = summary?.budgetStatus.some((b) => b.isOverBudget) ?? false;
  const completedGoal = summary?.savingsGoals.find(
    (g) => g.targetAmount > 0 && g.currentAmount >= g.targetAmount,
  );
  const primaryInsight = insights[0];

  const mascotState: MascotState =
    summary && summary.availableBalance < 0
      ? "sad"
      : isOverAnyBudget
        ? "surprised"
        : completedGoal || !summary || summary.availableBalance >= 0
          ? "happy"
          : "idle";

  const nemoBannerText = isOverAnyBudget
    ? "You've crossed a monthly budget limit. Ask Nemo how to rebalance."
    : completedGoal
      ? `Congrats! You reached your "${completedGoal.title}" savings goal!`
      : summary && summary.availableBalance > 0
        ? `You have ${formatMoney(summary.availableBalance, currency)} left this month!`
        : "Ask Nemo AI to review your spending, budgets & goals.";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 164 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading && Boolean(summary)} onRefresh={refreshSummary} />
        }
      >
        {/* Top Bar (empty left, notification + profile right) */}
        <View className="flex-row items-center justify-end gap-2.5 px-5 pt-2 pb-2">
          <Pressable
            onPress={() => router.push("/notifications")}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            className="relative h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6] active:opacity-75"
          >
            <Bell size={18} color="#111827" />
            {unreadCount > 0 ? (
              <View className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border border-white bg-[#EB3B3B]" />
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => router.push("/profile")}
            accessibilityRole="button"
            accessibilityLabel="Profile"
            className="active:opacity-80"
          >
            <Avatar size="sm" alt={user?.name ?? "Profile"} className="h-10 w-10 bg-[#F3BAFF]">
              {user?.image ? <Avatar.Image source={{ uri: user.image }} /> : null}
              <Avatar.Fallback>
                <Text className="font-sans text-[13px] font-bold text-[#111827]">{initials}</Text>
              </Avatar.Fallback>
            </Avatar>
          </Pressable>
        </View>

        {isLoading && !summary ? (
          <View className="items-center justify-center py-20">
            <Spinner size="lg" />
            <Text className="font-sans mt-3 text-[13px] text-[#6B7280]">
              Loading your financial overview...
            </Text>
          </View>
        ) : (
          <View className="gap-5 px-5">
            {/* Hero Balance + Mascot Section */}
            <View className="gap-3 pt-1">
              <View className="relative flex-row items-end justify-between">
                <View className="flex-1 gap-1.5 pr-2 pb-2">
                  <Text className="font-sans text-[14px] font-medium text-[#6B7280]">
                    Available balance
                  </Text>
                  <Text
                    className={`font-sans text-[34px] font-bold tracking-tight ${
                      (summary?.availableBalance ?? 0) < 0 ? "text-[#DC2626]" : "text-[#111827]"
                    }`}
                    numberOfLines={1}
                  >
                    {formatMoney(summary?.availableBalance ?? 0, currency)}
                  </Text>
                  <View className="self-start rounded-full bg-[#F3F4F6] px-3 py-1">
                    <Text className="font-sans text-[11.5px] font-medium text-[#374151]">
                      Savings {formatMoney(summary?.currentSavings ?? 0, currency)}
                      {summary?.existingDebt
                        ? ` · Debt ${formatMoney(summary.existingDebt, currency)}`
                        : ""}
                    </Text>
                  </View>
                </View>

                <View className="relative items-center justify-end pb-1">
                  <View className="absolute right-0 bottom-0 h-11 w-24 rounded-tl-full bg-[#DCEBFF]" />
                  <Mascot size={78} state={mascotState} interactive />
                </View>
              </View>

              {/* Nemo Cashflow Banner */}
              <PressableFeedback
                onPress={() => router.push("/ai")}
                className="overflow-hidden rounded-3xl bg-[#DCEBFF] px-4 py-3"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center gap-3">
                  <Mascot size={42} state={mascotState} interactive={false} />
                  <View className="h-8 w-px bg-[#BFDBFE]" />
                  <Text
                    className="font-sans flex-1 text-[13px] font-semibold leading-4 text-[#111827]"
                    numberOfLines={2}
                  >
                    {nemoBannerText}
                  </Text>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
                    <ArrowRight size={16} color="#111827" />
                  </View>
                </View>
              </PressableFeedback>
            </View>

            {/* 2-Card Pastel Spend & Income Bento + Pill Actions */}
            <View className="gap-3">
              <View className="flex-row gap-3">
                <PressableFeedback
                  onPress={() => router.push("/transactions")}
                  className="relative flex-1 overflow-hidden rounded-3xl bg-[#F6C8FF] px-4 py-4"
                >
                  <PressableFeedback.Highlight />
                  <View className="gap-1.5">
                    <ArrowUpRight size={18} color="#111827" />
                    <Text className="font-sans mt-1 text-[12px] font-medium text-[#1F2937]/80">
                      Monthly Spend
                    </Text>
                    <Text
                      className="font-sans text-[22px] font-bold tracking-tight text-[#111827]"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {formatMoney(summary?.totalMonthlyExpenses ?? 0, currency)}
                    </Text>
                  </View>
                  <View
                    pointerEvents="none"
                    className="mt-3 flex-row items-end justify-end gap-1.5 opacity-60"
                  >
                    <View className="h-4 w-3 rounded-t-md bg-[#E694F7]" />
                    <View className="h-7 w-3 rounded-t-md bg-[#E694F7]" />
                    <View className="h-10 w-3 rounded-t-md bg-[#DC7DF2]" />
                    <View className="h-8 w-3 rounded-t-md bg-[#E694F7]" />
                  </View>
                </PressableFeedback>

                <PressableFeedback
                  onPress={() => router.push("/transactions")}
                  className="relative flex-1 overflow-hidden rounded-3xl bg-[#C2F7D9] px-4 py-4"
                >
                  <PressableFeedback.Highlight />
                  <View className="gap-1.5">
                    <ArrowDownLeft size={18} color="#111827" />
                    <Text className="font-sans mt-1 text-[12px] font-medium text-[#1F2937]/80">
                      Monthly Income
                    </Text>
                    <Text
                      className="font-sans text-[22px] font-bold tracking-tight text-[#111827]"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {formatMoney(summary?.totalMonthlyIncome ?? 0, currency)}
                    </Text>
                  </View>
                  <View
                    pointerEvents="none"
                    className="mt-3 flex-row items-end justify-end gap-1.5 opacity-60"
                  >
                    <View className="h-4 w-3 rounded-t-md bg-[#8BE7B4]" />
                    <View className="h-7 w-3 rounded-t-md bg-[#8BE7B4]" />
                    <View className="h-10 w-3 rounded-t-md bg-[#6ADBA0]" />
                  </View>
                </PressableFeedback>
              </View>

              <View className="flex-row gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  onPress={() => router.push("/transactions")}
                  className="h-12 flex-1 rounded-full bg-[#111827] px-3"
                >
                  <Plus size={16} color="#FFFFFF" />
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-white"
                  >
                    Log Expense
                  </Button.Label>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  onPress={() => router.push("/transactions")}
                  className="h-12 flex-1 rounded-full bg-[#F5F5F7] px-3"
                >
                  <Plus size={16} color="#111827" />
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-[#111827]"
                  >
                    Add Income
                  </Button.Label>
                </Button>
              </View>
            </View>

            {/* Recent Activity */}
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
                  Recent activity
                </Text>

                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push("/transactions")}
                  className="h-8 rounded-full bg-[#F5F5F7] px-3"
                >
                  <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                    View all
                  </Button.Label>
                  <ArrowRight size={14} color="#111827" />
                </Button>
              </View>

              {summary && summary.recentTransactions.length > 0 ? (
                <View className="gap-2.5">
                  {summary.recentTransactions.map((tx, index) => {
                    const isIncome = tx.type === "income";
                    const badge = getCategoryBadge(tx.category, isIncome, index);
                    return (
                      <PressableFeedback
                        key={tx.id}
                        onPress={() => router.push("/transactions")}
                        className="overflow-hidden rounded-[22px] bg-[#F5F5F7] px-3 py-2.5"
                      >
                        <PressableFeedback.Highlight />
                        <View className="flex-row items-center justify-between gap-3 pr-1.5">
                          <View className="flex-1 flex-row items-center gap-3">
                            <View
                              style={{ backgroundColor: badge.bgColor }}
                              className="h-11 w-11 items-center justify-center rounded-2xl"
                            >
                              {badge.icon}
                            </View>
                            <View className="flex-1">
                              <Text
                                numberOfLines={1}
                                className="font-sans text-[15px] font-semibold text-[#111827]"
                              >
                                {tx.isEstimated
                                  ? tx.description.replace(/^Estimated\s+/i, "")
                                  : tx.description}
                              </Text>
                              <Text
                                numberOfLines={1}
                                className="font-sans mt-0.5 text-[12px] capitalize text-[#6B7280]"
                              >
                                {tx.category}
                              </Text>
                            </View>
                          </View>

                          <View className="shrink-0 items-end">
                            <Text
                              className={`font-sans text-[15px] font-bold ${
                                isIncome ? "text-[#10B981]" : "text-[#111827]"
                              }`}
                            >
                              {isIncome ? "+" : "-"}
                              {formatMoney(tx.amount, currency)}
                            </Text>
                            {tx.isEstimated ? (
                              <Text className="font-sans mt-0.5 text-[10.5px] font-medium text-[#9CA3AF]">
                                Estimated
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </PressableFeedback>
                    );
                  })}
                </View>
              ) : (
                <View className="rounded-2xl bg-[#F5F5F7] p-4">
                  <Text className="font-sans text-[13px] text-[#6B7280]">
                    No transactions recorded yet. Log an expense or import a bank statement.
                  </Text>
                </View>
              )}
            </View>

            {/* Personalized Insights & Monthly Budget */}
            <View className="gap-3">
              {/* Highlight Insight Banner */}
              {primaryInsight || overallBudget ? (
                <PressableFeedback
                  onPress={() =>
                    router.push({
                      pathname: "/ai",
                      params: {
                        prompt:
                          primaryInsight?.prompt ?? "How can I stay within my monthly budget?",
                      },
                    })
                  }
                  className={`overflow-hidden rounded-3xl px-4 py-4 ${
                    primaryInsight?.tone === "warning" || isOverAnyBudget
                      ? "bg-[#FFD5E0]"
                      : primaryInsight?.tone === "positive"
                        ? "bg-[#CCF4DC]"
                        : "bg-[#D6E7FF]"
                  }`}
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 gap-1.5">
                      <Text className="font-sans text-[18px] font-bold leading-6 text-[#111827]">
                        {primaryInsight?.title ??
                          (isOverAnyBudget
                            ? "Approaching monthly limit"
                            : "Monthly pace looks good")}
                      </Text>
                      <View
                        className={`self-start rounded-full px-2.5 py-1 ${
                          primaryInsight?.tone === "warning" || isOverAnyBudget
                            ? "bg-[#FFC4D4]"
                            : primaryInsight?.tone === "positive"
                              ? "bg-[#B5EFCF]"
                              : "bg-[#C2DBFF]"
                        }`}
                      >
                        <Text
                          className={`font-sans text-[11px] font-semibold ${
                            primaryInsight?.tone === "warning" || isOverAnyBudget
                              ? "text-[#BE123C]"
                              : primaryInsight?.tone === "positive"
                                ? "text-[#047857]"
                                : "text-[#1D4ED8]"
                          }`}
                        >
                          {overallBudget
                            ? `${overallBudget.percent}% used · ${formatMoney(Math.max(0, overallBudget.remaining), currency)} left`
                            : primaryInsight?.description}
                        </Text>
                      </View>
                    </View>

                    <View pointerEvents="none" className="flex-row items-end gap-1.5 pt-2">
                      <View
                        className={`h-5 w-4 rounded-md ${
                          primaryInsight?.tone === "warning" || isOverAnyBudget
                            ? "bg-[#FDA4AF]"
                            : "bg-[#93C5FD]"
                        }`}
                      />
                      <View
                        className={`h-8 w-4 rounded-md ${
                          primaryInsight?.tone === "warning" || isOverAnyBudget
                            ? "bg-[#FB7185]"
                            : "bg-[#60A5FA]"
                        }`}
                      />
                      <View
                        className={`h-12 w-4 rounded-md ${
                          primaryInsight?.tone === "warning" || isOverAnyBudget
                            ? "bg-[#EF4444]"
                            : "bg-[#2563EB]"
                        }`}
                      />
                    </View>
                  </View>
                </PressableFeedback>
              ) : null}

              {/* Monthly Budget Progress */}
              <PressableFeedback
                onPress={() => router.push("/transactions")}
                className="overflow-hidden rounded-3xl bg-[#DCEBFF] px-4 py-4"
              >
                <PressableFeedback.Highlight />
                <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <View className="flex-1">
                      <Text className="font-sans text-[15px] font-bold text-[#111827]">
                        Monthly Budget
                      </Text>
                      <Text className="font-sans text-[12px] font-medium text-[#374151]">
                        {overallBudget
                          ? `${formatMoney(overallBudget.spent, currency)} / ${formatMoney(overallBudget.monthlyLimit, currency)} · ${overallBudget.percent}%`
                          : "Tap to set your monthly spending limit"}
                      </Text>
                    </View>
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
                      <ArrowRight size={16} color="#111827" />
                    </View>
                  </View>

                  {overallBudget ? (
                    <View className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                      <View
                        style={{
                          width: `${Math.min(overallBudget.percent, 100)}%`,
                          backgroundColor: overallBudget.percent >= 100 ? "#111827" : "#2563EB",
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  ) : null}
                </View>
              </PressableFeedback>
            </View>

            {/* Expense Breakdown */}
            {summary && summary.expenseBreakdown.length > 0 ? (
              <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="font-sans text-[18px] font-bold tracking-tight text-[#111827]">
                    Expense Breakdown
                  </Text>
                  <Pressable
                    onPress={() => router.push("/transactions")}
                    className="rounded-full bg-[#E5E7EB]/80 px-3 py-1 active:opacity-75"
                  >
                    <Text className="font-sans text-[11.5px] font-semibold text-[#111827]">
                      This month
                    </Text>
                  </Pressable>
                </View>

                <View className="flex-row items-center gap-4">
                  <ExpenseDonutChart
                    items={summary.expenseBreakdown.slice(0, 5)}
                    totalAmount={summary.totalMonthlyExpenses}
                    currency={currency}
                  />

                  <View className="flex-1 gap-2.5">
                    {summary.expenseBreakdown.slice(0, 5).map((item, idx) => {
                      const dotColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                      const formattedAmount = formatMoney(item.amount, currency).replace(
                        /\.00$/,
                        "",
                      );
                      return (
                        <View
                          key={item.category}
                          className="flex-row items-center justify-between gap-2"
                        >
                          <View className="flex-1 flex-row items-center gap-2">
                            <View
                              style={{ backgroundColor: dotColor }}
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                            />
                            <Text
                              numberOfLines={1}
                              className="flex-1 font-sans text-[13px] font-semibold capitalize text-[#111827]"
                            >
                              {item.category}
                            </Text>
                          </View>

                          <Text className="shrink-0 font-sans text-[13px] font-bold text-[#111827]">
                            {formattedAmount}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {/* Savings Goals */}
            <View className="gap-3.5 rounded-3xl bg-[#F5F5F7] p-5">
              <View className="flex-row items-center justify-between gap-3">
                <Text
                  numberOfLines={1}
                  className="flex-1 font-sans text-[17px] font-bold text-[#111827]"
                >
                  Savings Goals
                </Text>
                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => router.push("/transactions")}
                  className="h-8 shrink-0 rounded-full bg-[#111827] px-3.5"
                >
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[12px] font-semibold text-white"
                  >
                    {summary?.savingsGoals.length ? "Manage" : "Create goal"}
                  </Button.Label>
                </Button>
              </View>

              {summary && summary.savingsGoals.length > 0 ? (
                <View className="gap-3">
                  {summary.savingsGoals.slice(0, 3).map((goal, idx) => {
                    const pct =
                      goal.targetAmount > 0
                        ? Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100)
                        : 0;
                    const barColor = GOAL_COLORS[idx % GOAL_COLORS.length];
                    return (
                      <View key={goal.id} className="gap-1.5">
                        <View className="flex-row items-center justify-between gap-2">
                          <Text
                            numberOfLines={1}
                            className="flex-1 font-sans text-[13px] font-semibold text-[#111827]"
                          >
                            {goal.title}
                          </Text>
                          <Text className="shrink-0 font-sans text-[12px] font-medium text-[#374151]">
                            {formatMoney(goal.currentAmount, currency)} /{" "}
                            {formatMoney(goal.targetAmount, currency)}
                          </Text>
                        </View>
                        <View className="h-2.5 w-full overflow-hidden rounded-full bg-white">
                          <View
                            style={{ width: `${pct}%`, backgroundColor: barColor }}
                            className="h-full rounded-full"
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text className="font-sans text-[13px] leading-5 text-[#6B7280]">
                  Set a savings target to track your progress alongside your monthly budget.
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {tourStep === "dashboard_overview" ? (
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", left: 16, right: 16, bottom: 112 }}
        >
          <TourCard
            stepLabel="1 of 8"
            title="Welcome to your Dashboard"
            description="Track your monthly balance, income, spending breakdown, budgets, and savings goals all in one glance."
            primaryLabel="Next"
            onPrimaryPress={() => setTourStep("nav_overview")}
            onSkipPress={() => void completeTour()}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

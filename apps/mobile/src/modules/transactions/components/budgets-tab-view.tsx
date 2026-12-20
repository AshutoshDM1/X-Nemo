import { Button } from "heroui-native";
import { Text, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { Card as CardIcon, Plus, Trash9 } from "reicon-react-native";
import type { FinanceSummary } from "@/modules/finance";
import { formatMoney, getCategoryBadge } from "../utils/formatters";

type BudgetsTabViewProps = {
  currency: string;
  summary: FinanceSummary | null;
  onOpenSetBudget: () => void;
  onRemoveBudget: (id: string) => void;
};

export function BudgetsTabView({
  currency,
  summary,
  onOpenSetBudget,
  onRemoveBudget,
}: BudgetsTabViewProps) {
  const budgets = summary?.budgetStatus ?? [];

  return (
    <View className="gap-4">
      {/* Pastel Blue Hero Banner */}
      <View className="flex-row items-center justify-between overflow-hidden rounded-3xl bg-[#DCEBFF] px-5 py-5">
        <View className="flex-1 pr-3">
          <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
            Monthly Budgets
          </Text>
          <Text className="font-sans mt-1 text-[13px] leading-4 text-[#4B5563]">
            {"Track and control your\nspending."}
          </Text>
        </View>

        <View className="relative flex-row items-end gap-1.5 pt-4 pr-1">
          <View className="absolute -top-0.5 right-0">
            <Svg width={28} height={24} viewBox="0 0 28 24" fill="none">
              <Line
                x1={6}
                y1={14}
                x2={10}
                y2={5}
                stroke="#2563EB"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Line
                x1={14}
                y1={16}
                x2={21}
                y2={9}
                stroke="#2563EB"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Line
                x1={17}
                y1={21}
                x2={25}
                y2={19}
                stroke="#2563EB"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <View className="h-6 w-4 rounded-md bg-[#93C5FD]" />
          <View className="h-9 w-4 rounded-md bg-[#60A5FA]" />
          <View className="h-13 w-4 rounded-md bg-[#2563EB]" />
        </View>
      </View>

      {/* Section Header */}
      <View className="flex-row items-center justify-between gap-3 pt-1">
        <Text className="font-sans text-[19px] font-bold tracking-tight text-[#111827]">
          Your Budgets
        </Text>

        <Button
          variant="secondary"
          size="sm"
          onPress={onOpenSetBudget}
          className="h-9 shrink-0 rounded-full bg-[#F3F4F6] px-3.5"
        >
          <Plus size={14} color="#111827" />
          <Button.Label className="font-sans text-[12.5px] font-semibold text-[#111827]">
            Set Budget
          </Button.Label>
        </Button>
      </View>

      {/* Budget Cards List */}
      {budgets.length === 0 ? (
        <View className="rounded-3xl bg-[#F5F5F7] px-5 py-8">
          <Text className="font-sans text-center text-[13px] text-[#6B7280]">
            No budgets configured yet. Tap Set Budget to set an overall or category limit.
          </Text>
        </View>
      ) : (
        <View className="gap-3">
          {budgets.map((b, index) => {
            const isOverall = b.category === "overall";
            const badge = isOverall
              ? { bgColor: "#FEF09C", icon: <CardIcon size={18} color="#111827" /> }
              : getCategoryBadge(b.category, false, index);

            return (
              <View
                key={b.id}
                className="flex-row items-center gap-3 rounded-3xl bg-[#F5F5F7] px-3.5 py-3.5"
              >
                <View
                  style={{ backgroundColor: badge.bgColor }}
                  className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                >
                  {badge.icon}
                </View>

                <View className="flex-1 gap-1.5">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      numberOfLines={1}
                      className="flex-1 font-sans text-[14.5px] font-bold capitalize text-[#111827]"
                    >
                      {isOverall ? "Overall Monthly Budget" : b.category}
                    </Text>

                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => onRemoveBudget(b.id)}
                      accessibilityLabel={`Delete ${b.category} budget`}
                      className="h-7 w-7 rounded-full bg-white/80"
                    >
                      <Trash9 size={13} color="#6B7280" />
                    </Button>
                  </View>

                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-sans text-[12px] font-medium text-[#6B7280]">
                      {formatMoney(b.spent, currency)} / {formatMoney(b.monthlyLimit, currency)}
                    </Text>
                    <Text
                      className={`font-sans text-[12px] font-bold ${
                        b.isOverBudget ? "text-[#DC2626]" : "text-[#059669]"
                      }`}
                    >
                      {b.remaining >= 0
                        ? `${formatMoney(b.remaining, currency)} left`
                        : `${formatMoney(Math.abs(b.remaining), currency)} over`}
                    </Text>
                  </View>

                  <View className="mt-0.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <View
                      style={{
                        width: `${Math.min(b.percent, 100)}%`,
                        backgroundColor: b.isOverBudget
                          ? "#EB3B3B"
                          : b.percent >= 80
                            ? "#F59E0B"
                            : "#111827",
                      }}
                      className="h-full rounded-full"
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

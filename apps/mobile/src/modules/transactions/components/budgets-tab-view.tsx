import { Button } from "heroui-native";
import { Text, View } from "react-native";
import { Card as CardIcon, Plus, Trash9 } from "reicon-react-native";
import type { FinanceSummary } from "@/modules/finance";
import { formatMoney } from "../utils/formatters";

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
    <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FEF09C]">
            <CardIcon size={18} color="#111827" />
          </View>
          <Text className="font-sans text-[17px] font-bold text-[#111827]">Monthly Budgets</Text>
        </View>

        <Button
          variant="primary"
          size="sm"
          onPress={onOpenSetBudget}
          className="h-8 rounded-full bg-[#111827] px-3"
        >
          <Plus size={13} color="#FFFFFF" />
          <Button.Label className="font-sans text-[12px] font-semibold text-white">
            Set Budget
          </Button.Label>
        </Button>
      </View>

      {budgets.length === 0 ? (
        <Text className="font-sans py-4 text-center text-[13px] text-[#6B7280]">
          No budgets configured yet. Tap Set Budget to set an overall or category limit.
        </Text>
      ) : (
        <View className="gap-3">
          {budgets.map((b) => (
            <View key={b.id} className="gap-2 rounded-2xl bg-white p-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[14px] font-bold capitalize text-[#111827]">
                  {b.category === "overall" ? "Overall Monthly Budget" : b.category}
                </Text>
                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => onRemoveBudget(b.id)}
                  accessibilityLabel={`Delete ${b.category} budget`}
                  className="h-8 w-8 rounded-full"
                >
                  <Trash9 size={15} color="#9CA3AF" />
                </Button>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[12px] text-[#4B5563]">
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

              <View className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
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
          ))}
        </View>
      )}
    </View>
  );
}

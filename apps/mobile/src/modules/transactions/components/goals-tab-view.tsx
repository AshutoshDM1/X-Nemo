import { Button } from "heroui-native";
import { Text, View } from "react-native";
import { ChartTrend, Plus, Trash9 } from "reicon-react-native";
import type { FinanceSummary } from "@/modules/finance";
import { formatMoney } from "../utils/formatters";

type GoalsTabViewProps = {
  currency: string;
  summary: FinanceSummary | null;
  isMutating: boolean;
  onOpenNewGoal: () => void;
  onContributeGoal: (goalId: string, amount: number) => void;
  onRemoveGoal: (goalId: string) => void;
};

export function GoalsTabView({
  currency,
  summary,
  isMutating,
  onOpenNewGoal,
  onContributeGoal,
  onRemoveGoal,
}: GoalsTabViewProps) {
  const goals = summary?.savingsGoals ?? [];

  return (
    <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#B3F7D0]">
            <ChartTrend size={18} color="#111827" />
          </View>
          <Text className="font-sans text-[17px] font-bold text-[#111827]">Savings Goals</Text>
        </View>

        <Button
          variant="primary"
          size="sm"
          onPress={onOpenNewGoal}
          className="h-8 rounded-full bg-[#111827] px-3"
        >
          <Plus size={13} color="#FFFFFF" />
          <Button.Label className="font-sans text-[12px] font-semibold text-white">
            New Goal
          </Button.Label>
        </Button>
      </View>

      {goals.length === 0 ? (
        <Text className="font-sans py-4 text-center text-[13px] text-[#6B7280]">
          No savings goals yet. Tap New Goal to start saving toward a target.
        </Text>
      ) : (
        <View className="gap-3">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100)
                : 0;
            return (
              <View key={goal.id} className="gap-2.5 rounded-2xl bg-white p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[14px] font-bold text-[#111827]">
                    {goal.title}
                  </Text>
                  <Button
                    isIconOnly
                    variant="ghost"
                    size="sm"
                    onPress={() => onRemoveGoal(goal.id)}
                    accessibilityLabel={`Delete ${goal.title}`}
                    className="h-8 w-8 rounded-full"
                  >
                    <Trash9 size={15} color="#9CA3AF" />
                  </Button>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[12px] text-[#4B5563]">
                    {formatMoney(goal.currentAmount, currency)} of{" "}
                    {formatMoney(goal.targetAmount, currency)}
                  </Text>
                  <Text className="font-sans text-[12px] font-bold text-[#059669]">{pct}%</Text>
                </View>

                <View className="h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
                  <View style={{ width: `${pct}%` }} className="h-full rounded-full bg-[#10B981]" />
                </View>

                <View className="flex-row gap-2 pt-0.5">
                  {[25, 50, 100].map((amt) => (
                    <Button
                      key={amt}
                      variant="secondary"
                      size="sm"
                      isDisabled={isMutating}
                      onPress={() => onContributeGoal(goal.id, amt)}
                      className="h-8 rounded-full bg-[#F5F5F7] px-3"
                    >
                      <Button.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                        +{formatMoney(amt, currency).replace(".00", "")}
                      </Button.Label>
                    </Button>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

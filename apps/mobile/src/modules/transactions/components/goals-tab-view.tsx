import { Button } from "heroui-native";
import { Text, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { Plus, Trash9 } from "reicon-react-native";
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

const GOAL_THEMES = [
  { color: "#22C55E", badgeBg: "#DCFCE7" },
  { color: "#F59E0B", badgeBg: "#FEF3C7" },
  { color: "#2563EB", badgeBg: "#DBEAFE" },
  { color: "#A855F7", badgeBg: "#F3E8FF" },
] as const;

function GoalProgressRing({ percent, color }: { percent: number; color: string }) {
  const size = 56;
  const strokeWidth = 5.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(Math.max(percent, 0), 100);
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <Text className="font-sans absolute text-[12px] font-bold text-[#111827]">{clamped}%</Text>
    </View>
  );
}

function getGoalAccentColor(index: number): string {
  return GOAL_THEMES[index % GOAL_THEMES.length].color;
}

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
    <View className="gap-4">
      {/* Pastel Green Hero Banner */}
      <View className="flex-row items-center justify-between overflow-hidden rounded-3xl bg-[#C2F7D9] px-5 py-5">
        <View className="flex-1 pr-3">
          <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
            Savings Goals
          </Text>
          <Text className="font-sans mt-1 text-[13px] leading-4 text-[#1F2937]/80">
            {"Plan, save and reach your\ngoals faster."}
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
                stroke="#059669"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Line
                x1={14}
                y1={16}
                x2={21}
                y2={9}
                stroke="#059669"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Line
                x1={17}
                y1={21}
                x2={25}
                y2={19}
                stroke="#059669"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <View className="h-6 w-4 rounded-md bg-[#86EFAC]" />
          <View className="h-9 w-4 rounded-md bg-[#34D399]" />
          <View className="h-13 w-4 rounded-md bg-[#059669]" />
        </View>
      </View>

      {/* Section Header */}
      <View className="flex-row items-center justify-between gap-3 pt-1">
        <Text className="font-sans text-[19px] font-bold tracking-tight text-[#111827]">
          Your Goals
        </Text>

        <Button
          variant="secondary"
          size="sm"
          onPress={onOpenNewGoal}
          className="h-9 shrink-0 rounded-full bg-[#F3F4F6] px-3.5"
        >
          <Plus size={14} color="#111827" />
          <Button.Label className="font-sans text-[12.5px] font-semibold text-[#111827]">
            New Goal
          </Button.Label>
        </Button>
      </View>

      {goals.length === 0 ? (
        <View className="rounded-3xl bg-[#F5F5F7] px-5 py-8">
          <Text className="font-sans text-center text-[13px] text-[#6B7280]">
            No savings goals yet. Tap New Goal to start saving toward a target.
          </Text>
        </View>
      ) : (
        <View className="gap-3">
          {goals.map((goal, index) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100)
                : 0;
            const accentColor = getGoalAccentColor(index);

            return (
              <View
                key={goal.id}
                className="flex-row items-center gap-3.5 rounded-3xl bg-[#F5F5F7] px-3.5 py-4"
              >
                <GoalProgressRing percent={pct} color={accentColor} />

                <View className="flex-1 gap-2">
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-sans text-[14.5px] font-bold text-[#111827]"
                      >
                        {goal.title}
                      </Text>
                      <Text className="font-sans text-[12px] font-medium text-[#6B7280]">
                        {formatMoney(goal.currentAmount, currency).replace(".00", "")} /{" "}
                        {formatMoney(goal.targetAmount, currency).replace(".00", "")}
                      </Text>
                    </View>

                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => onRemoveGoal(goal.id)}
                      accessibilityLabel={`Delete ${goal.title}`}
                      className="h-7 w-7 rounded-full bg-white/80"
                    >
                      <Trash9 size={13} color="#6B7280" />
                    </Button>
                  </View>

                  <View className="flex-row gap-2 pt-0.5">
                    {[25, 50, 100].map((amt) => (
                      <Button
                        key={amt}
                        variant="secondary"
                        size="sm"
                        isDisabled={isMutating}
                        onPress={() => onContributeGoal(goal.id, amt)}
                        className="h-7 rounded-full bg-white px-3"
                      >
                        <Button.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                          +{formatMoney(amt, currency).replace(".00", "")}
                        </Button.Label>
                      </Button>
                    ))}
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

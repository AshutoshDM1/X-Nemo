import { PressableFeedback } from "heroui-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { ArrowRight, Bell, Bulb, ChartTrend, Wallet } from "reicon-react-native";

export type PromptChipItem = {
  id: string;
  label: string;
  prompt: string;
  cardBg: string;
  icon: ReactNode;
};

const PRIMARY_PROMPTS: PromptChipItem[] = [
  {
    id: "quick-tx",
    label: "Log an expense or income",
    prompt: "I want to log a new transaction.",
    cardBg: "bg-[#F3BAFF]",
    icon: <Wallet size={17} color="#111827" />,
  },
  {
    id: "visual-budgets",
    label: "Visual budget & spending check",
    prompt: "Show me a visual breakdown of my monthly budgets and spending.",
    cardBg: "bg-[#B3F7D0]",
    icon: <ChartTrend size={17} color="#111827" />,
  },
  {
    id: "set-budget-amount",
    label: "Set a category budget",
    prompt: "I want to set a new monthly budget for a category.",
    cardBg: "bg-[#FEF09C]",
    icon: <Wallet size={17} color="#111827" />,
  },
  {
    id: "goal-contrib",
    label: "Contribute to a savings goal",
    prompt: "Help me contribute money to one of my savings goals.",
    cardBg: "bg-[#BFE3FF]",
    icon: <Bulb size={17} color="#111827" />,
  },
];

const EXTRA_PROMPTS: PromptChipItem[] = [
  {
    id: "simulate-buy",
    label: "Check if I can afford a purchase",
    prompt: "Can I afford a planned purchase? Ask me which item and how much.",
    cardBg: "bg-[#FCE7F3]",
    icon: <Bulb size={17} color="#111827" />,
  },
  {
    id: "project-goal",
    label: "Project my savings goal timeline",
    prompt: "Help me project how long it will take to reach my savings goal.",
    cardBg: "bg-[#DCFCE7]",
    icon: <ChartTrend size={17} color="#111827" />,
  },
  {
    id: "pick-categories",
    label: "Pick categories to cut spending",
    prompt: "Let me select spending categories where I should cut back.",
    cardBg: "bg-[#FEF3C7]",
    icon: <ChartTrend size={17} color="#111827" />,
  },
  {
    id: "alerts",
    label: "Review my alerts & notifications",
    prompt: "Show my unread financial notifications and let me mark them read.",
    cardBg: "bg-[#E0F2FE]",
    icon: <Bell size={17} color="#111827" />,
  },
  {
    id: "clean-tx",
    label: "Review or remove a transaction",
    prompt: "Show my recent transactions and let me pick one to remove with confirmation.",
    cardBg: "bg-[#FEE2E2]",
    icon: <Wallet size={17} color="#111827" />,
  },
];

type PromptChipsProps = {
  expanded: boolean;
  onToggleExpand: () => void;
  onSelect: (prompt: string) => void;
};

export function PromptChips({ expanded, onToggleExpand, onSelect }: PromptChipsProps) {
  const visiblePrompts = expanded ? [...PRIMARY_PROMPTS, ...EXTRA_PROMPTS] : PRIMARY_PROMPTS;

  return (
    <View className="w-full gap-2.5 px-2">
      {visiblePrompts.map((item) => (
        <PressableFeedback
          key={item.id}
          onPress={() => onSelect(item.prompt)}
          accessibilityLabel={item.label}
          className={`overflow-hidden rounded-2xl px-3.5 py-3 ${item.cardBg}`}
        >
          <PressableFeedback.Highlight />
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/75">
                {item.icon}
              </View>
              <Text className="font-sans flex-1 text-[13.5px] font-semibold text-[#111827]">
                {item.label}
              </Text>
            </View>
            <ArrowRight size={15} color="#111827" />
          </View>
        </PressableFeedback>
      ))}

      <Pressable
        onPress={onToggleExpand}
        accessibilityRole="button"
        accessibilityLabel={expanded ? "Show fewer prompts" : "Show more prompts"}
        className="mt-0.5 flex-row items-center justify-center gap-2 self-center rounded-full bg-[#F5F5F7] px-4 py-2 active:opacity-75"
      >
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Circle cx={5} cy={12} r={2} fill="#111827" />
          <Circle cx={12} cy={12} r={2} fill="#111827" />
          <Circle cx={19} cy={12} r={2} fill="#111827" />
        </Svg>
        <Text className="font-sans text-[12.5px] font-semibold text-[#111827]">
          {expanded ? "Less" : "More"}
        </Text>
      </Pressable>
    </View>
  );
}

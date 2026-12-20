import { PressableFeedback } from "heroui-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { ArrowRight, Bulb, ChartTrend, Wallet } from "reicon-react-native";

export type PromptChipItem = {
  id: string;
  label: string;
  prompt: string;
  cardBg: string;
  icon: ReactNode;
};

const DEMO_PROMPTS: PromptChipItem[] = [
  {
    id: "bills",
    label: "Log an expense for today",
    prompt: "Help me log a new expense for today.",
    cardBg: "bg-[#F3BAFF]",
    icon: <Wallet size={17} color="#111827" />,
  },
  {
    id: "spending",
    label: "Top spending this month",
    prompt: "Where am I spending most of my money this month?",
    cardBg: "bg-[#B3F7D0]",
    icon: <ChartTrend size={17} color="#111827" />,
  },
  {
    id: "budget",
    label: "Remaining monthly budget",
    prompt: "How much money do I have left in my monthly budget?",
    cardBg: "bg-[#FEF09C]",
    icon: <Wallet size={17} color="#111827" />,
  },
  {
    id: "savings",
    label: "Save faster for my goal",
    prompt: "How much should I save from my next paycheck?",
    cardBg: "bg-[#BFE3FF]",
    icon: <Bulb size={17} color="#111827" />,
  },
];

type PromptChipsProps = {
  onSelect: (prompt: string) => void;
};

export function PromptChips({ onSelect }: PromptChipsProps) {
  return (
    <View className="w-full gap-2.5 px-2">
      {DEMO_PROMPTS.map((item) => (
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
    </View>
  );
}

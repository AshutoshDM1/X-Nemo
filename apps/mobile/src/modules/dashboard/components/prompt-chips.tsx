import { Chip } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Bulb, ChartPie, ChartTrend, ChatRoundDots, Wallet } from "reicon-react-native";

export type PromptChipItem = {
  id: string;
  label: string;
  prompt: string;
  icon: ReactNode;
};

const SUGGESTION_CHIPS: PromptChipItem[] = [
  {
    id: "spending",
    label: "Spending",
    prompt: "Where am I spending most of my money this month?",
    icon: <ChartTrend size={15} color="#10B981" />,
  },
  {
    id: "budget",
    label: "Budget",
    prompt: "How much money do I have left in my monthly budget?",
    icon: <Wallet size={15} color="#2563EB" weight="Filled" />,
  },
  {
    id: "analyze",
    label: "Analyze",
    prompt: "Analyze my recurring subscriptions and expenses.",
    icon: <ChartPie size={15} color="#EC4899" weight="Filled" />,
  },
  {
    id: "ask",
    label: "Ask Anything",
    prompt: "Can I afford a weekend trip this month?",
    icon: <ChatRoundDots size={15} color="#6366F1" weight="Filled" />,
  },
  {
    id: "savings",
    label: "Savings Goal",
    prompt: "How much should I save from my next paycheck?",
    icon: <Bulb size={15} color="#F59E0B" weight="Filled" />,
  },
];

type PromptChipsProps = {
  onSelect: (prompt: string) => void;
};

export function PromptChips({ onSelect }: PromptChipsProps) {
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-2.5 px-4">
      {SUGGESTION_CHIPS.map((chip) => (
        <Chip
          key={chip.id}
          variant="secondary"
          size="md"
          onPress={() => onSelect(chip.prompt)}
          accessibilityLabel={chip.label}
          className="rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2"
        >
          {chip.icon}
          <Chip.Label className="text-[13px] font-medium text-[#374151]">{chip.label}</Chip.Label>
        </Chip>
      ))}
    </View>
  );
}

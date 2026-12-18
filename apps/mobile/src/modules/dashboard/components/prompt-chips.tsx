import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import {
  AnalyzeChipIcon,
  BudgetChipIcon,
  ChatChipIcon,
  SavingsChipIcon,
  TrendChipIcon,
} from "./dashboard-icons";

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
    icon: <TrendChipIcon />,
  },
  {
    id: "budget",
    label: "Budget",
    prompt: "How much money do I have left in my monthly budget?",
    icon: <BudgetChipIcon />,
  },
  {
    id: "analyze",
    label: "Analyze",
    prompt: "Analyze my recurring subscriptions and expenses.",
    icon: <AnalyzeChipIcon />,
  },
  {
    id: "ask",
    label: "Ask Anything",
    prompt: "Can I afford a weekend trip this month?",
    icon: <ChatChipIcon />,
  },
  {
    id: "savings",
    label: "Savings Goal",
    prompt: "How much should I save from my next paycheck?",
    icon: <SavingsChipIcon />,
  },
];

type PromptChipsProps = {
  onSelect: (prompt: string) => void;
};

export function PromptChips({ onSelect }: PromptChipsProps) {
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-2.5 px-4">
      {SUGGESTION_CHIPS.map((chip) => (
        <Pressable
          key={chip.id}
          onPress={() => onSelect(chip.prompt)}
          accessibilityRole="button"
          accessibilityLabel={chip.label}
          className="flex-row items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 shadow-2xs active:bg-[#F8FAFC]"
        >
          {chip.icon}
          <Text className="text-[13px] font-medium text-[#374151]">{chip.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

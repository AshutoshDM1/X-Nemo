import { Button, Chip, Input } from "heroui-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { TransactionRecord } from "@/modules/finance";

const EXPENSE_CATEGORIES = [
  "housing",
  "groceries",
  "transportation",
  "utilities",
  "shopping",
  "entertainment",
  "subscriptions",
  "healthcare",
  "other",
] as const;

const INCOME_FREQUENCIES = ["monthly", "biweekly", "weekly", "annual", "one-time"] as const;

function parsePositive(val: string): number {
  const n = Number.parseFloat(val.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function TransactionModal({
  visible,
  initial,
  isSaving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  initial?: TransactionRecord | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    type: "income" | "expense";
    amount: number;
    category: string;
    description: string;
  }) => Promise<void>;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {visible ? (
        <TransactionModalBody
          key={initial?.id ?? "new-tx"}
          initial={initial}
          isSaving={isSaving}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}

function TransactionModalBody({
  initial,
  isSaving,
  onClose,
  onSubmit,
}: {
  initial?: TransactionRecord | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    type: "income" | "expense";
    amount: number;
    category: string;
    description: string;
  }) => Promise<void>;
}) {
  const [type, setType] = useState<"income" | "expense">(initial?.type ?? "expense");
  const [amountText, setAmountText] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? "groceries");
  const [description, setDescription] = useState(initial?.description ?? "");

  const handleSave = async () => {
    const amount = parsePositive(amountText);
    const desc = description.trim();
    if (amount <= 0 || !desc) return;
    await onSubmit({
      type,
      amount,
      category: type === "income" ? "income" : category,
      description: desc,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 justify-end bg-black/40"
    >
      <View className="rounded-t-3xl bg-white p-5 pb-8">
        <View className="flex-row items-center justify-between pb-4">
          <Text className="font-sans text-[17px] font-bold text-[#111827]">
            {initial ? "Edit Transaction" : "Add Transaction"}
          </Text>
          <Pressable onPress={onClose}>
            <Text className="font-sans text-[14px] font-medium text-[#6B7280]">Cancel</Text>
          </Pressable>
        </View>

        <ScrollView className="max-h-[440px]" keyboardShouldPersistTaps="handled">
          <View className="gap-4">
            <View className="flex-row gap-2">
              {(["expense", "income"] as const).map((t) => {
                const active = type === t;
                return (
                  <Pressable key={t} onPress={() => setType(t)} className="flex-1">
                    <View
                      className={`items-center rounded-xl py-2.5 ${
                        active ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                      }`}
                    >
                      <Text
                        className={`font-sans text-[13px] font-semibold capitalize ${
                          active ? "text-white" : "text-[#374151]"
                        }`}
                      >
                        {t}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View className="gap-1.5">
              <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Amount</Text>
              <Input
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="numeric"
                placeholder="0.00"
                className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[16px] font-bold text-[#111827]"
              />
            </View>

            <View className="gap-1.5">
              <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
                Description
              </Text>
              <Input
                value={description}
                onChangeText={setDescription}
                placeholder="e.g. Trader Joe's, Monthly Rent"
                className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
              />
            </View>

            {type === "expense" ? (
              <View className="gap-2">
                <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Category</Text>
                <View className="flex-row flex-wrap gap-2">
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <Pressable key={cat} onPress={() => setCategory(cat)}>
                        <Chip
                          size="sm"
                          variant={active ? "primary" : "soft"}
                          className={`rounded-full px-3 py-1 ${
                            active ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[12px] capitalize ${
                              active ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {cat}
                          </Chip.Label>
                        </Chip>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Button
              variant="primary"
              size="lg"
              onPress={() => void handleSave()}
              isDisabled={isSaving || parsePositive(amountText) <= 0 || !description.trim()}
              className="mt-2 h-12 rounded-full bg-[#0047FF]"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-white">
                {isSaving ? "Saving..." : initial ? "Save Changes" : "Add Transaction"}
              </Button.Label>
            </Button>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export function IncomeModal({
  visible,
  isSaving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { source: string; amount: number; frequency: string }) => Promise<void>;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {visible ? (
        <IncomeModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
      ) : null}
    </Modal>
  );
}

function IncomeModalBody({
  isSaving,
  onClose,
  onSubmit,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { source: string; amount: number; frequency: string }) => Promise<void>;
}) {
  const [source, setSource] = useState("");
  const [amountText, setAmountText] = useState("");
  const [frequency, setFrequency] = useState("monthly");

  const handleSave = async () => {
    const amount = parsePositive(amountText);
    if (!source.trim() || amount <= 0) return;
    await onSubmit({ source: source.trim(), amount, frequency });
    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 justify-end bg-black/40"
    >
      <View className="gap-4 rounded-t-3xl bg-white p-5 pb-8">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans text-[17px] font-bold text-[#111827]">Add Income Source</Text>
          <Pressable onPress={onClose}>
            <Text className="font-sans text-[14px] font-medium text-[#6B7280]">Cancel</Text>
          </Pressable>
        </View>

        <Input
          value={source}
          onChangeText={setSource}
          placeholder="Source (e.g. Salary, Freelance)"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />
        <Input
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          placeholder="Amount"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />

        <View className="flex-row flex-wrap gap-2">
          {INCOME_FREQUENCIES.map((freq) => {
            const active = frequency === freq;
            return (
              <Pressable key={freq} onPress={() => setFrequency(freq)}>
                <Chip
                  size="sm"
                  variant={active ? "primary" : "soft"}
                  className={`rounded-full px-3 py-1 ${active ? "bg-[#0047FF]" : "bg-[#F3F4F6]"}`}
                >
                  <Chip.Label
                    className={`font-sans text-[12px] capitalize ${
                      active ? "text-white" : "text-[#374151]"
                    }`}
                  >
                    {freq}
                  </Chip.Label>
                </Chip>
              </Pressable>
            );
          })}
        </View>

        <Button
          variant="primary"
          size="lg"
          onPress={() => void handleSave()}
          isDisabled={isSaving || !source.trim() || parsePositive(amountText) <= 0}
          className="h-12 rounded-full bg-[#0047FF]"
        >
          <Button.Label className="font-sans text-[14px] font-semibold text-white">
            {isSaving ? "Saving..." : "Save Income"}
          </Button.Label>
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

export function BudgetModal({
  visible,
  isSaving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { category: string; monthlyLimit: number }) => Promise<void>;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {visible ? (
        <BudgetModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
      ) : null}
    </Modal>
  );
}

function BudgetModalBody({
  isSaving,
  onClose,
  onSubmit,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { category: string; monthlyLimit: number }) => Promise<void>;
}) {
  const [category, setCategory] = useState("overall");
  const [limitText, setLimitText] = useState("");

  const handleSave = async () => {
    const monthlyLimit = parsePositive(limitText);
    if (monthlyLimit <= 0) return;
    await onSubmit({ category, monthlyLimit });
    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 justify-end bg-black/40"
    >
      <View className="gap-4 rounded-t-3xl bg-white p-5 pb-8">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans text-[17px] font-bold text-[#111827]">Set Monthly Budget</Text>
          <Pressable onPress={onClose}>
            <Text className="font-sans text-[14px] font-medium text-[#6B7280]">Cancel</Text>
          </Pressable>
        </View>

        <View className="flex-row flex-wrap gap-2">
          {(["overall", ...EXPENSE_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <Pressable key={cat} onPress={() => setCategory(cat)}>
                <Chip
                  size="sm"
                  variant={active ? "primary" : "soft"}
                  className={`rounded-full px-3 py-1 ${active ? "bg-[#0047FF]" : "bg-[#F3F4F6]"}`}
                >
                  <Chip.Label
                    className={`font-sans text-[12px] capitalize ${
                      active ? "text-white" : "text-[#374151]"
                    }`}
                  >
                    {cat}
                  </Chip.Label>
                </Chip>
              </Pressable>
            );
          })}
        </View>

        <Input
          value={limitText}
          onChangeText={setLimitText}
          keyboardType="numeric"
          placeholder="Monthly limit amount"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />

        <Button
          variant="primary"
          size="lg"
          onPress={() => void handleSave()}
          isDisabled={isSaving || parsePositive(limitText) <= 0}
          className="h-12 rounded-full bg-[#0047FF]"
        >
          <Button.Label className="font-sans text-[14px] font-semibold text-white">
            {isSaving ? "Saving..." : "Save Budget"}
          </Button.Label>
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

export function GoalModal({
  visible,
  isSaving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    targetAmount: number;
    currentAmount?: number;
  }) => Promise<void>;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {visible ? <GoalModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} /> : null}
    </Modal>
  );
}

function GoalModalBody({
  isSaving,
  onClose,
  onSubmit,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    targetAmount: number;
    currentAmount?: number;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [targetText, setTargetText] = useState("");
  const [initialText, setInitialText] = useState("");

  const handleSave = async () => {
    const targetAmount = parsePositive(targetText);
    if (!title.trim() || targetAmount <= 0) return;
    await onSubmit({
      title: title.trim(),
      targetAmount,
      currentAmount: parsePositive(initialText),
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 justify-end bg-black/40"
    >
      <View className="gap-4 rounded-t-3xl bg-white p-5 pb-8">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans text-[17px] font-bold text-[#111827]">
            Create Savings Goal
          </Text>
          <Pressable onPress={onClose}>
            <Text className="font-sans text-[14px] font-medium text-[#6B7280]">Cancel</Text>
          </Pressable>
        </View>

        <Input
          value={title}
          onChangeText={setTitle}
          placeholder="Goal title (e.g. Emergency Fund)"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />
        <Input
          value={targetText}
          onChangeText={setTargetText}
          keyboardType="numeric"
          placeholder="Target amount"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />
        <Input
          value={initialText}
          onChangeText={setInitialText}
          keyboardType="numeric"
          placeholder="Already saved (optional)"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />

        <Button
          variant="primary"
          size="lg"
          onPress={() => void handleSave()}
          isDisabled={isSaving || !title.trim() || parsePositive(targetText) <= 0}
          className="h-12 rounded-full bg-[#0047FF]"
        >
          <Button.Label className="font-sans text-[14px] font-semibold text-white">
            {isSaving ? "Creating..." : "Create Goal"}
          </Button.Label>
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

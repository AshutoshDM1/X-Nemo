import { Button, Chip, Dialog, Input, Tabs, TextField } from "heroui-native";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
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
    <Dialog isOpen={visible} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-3xl bg-white p-5">
          {visible ? (
            <TransactionModalBody
              key={initial?.id ?? "new-tx"}
              initial={initial}
              isSaving={isSaving}
              onClose={onClose}
              onSubmit={onSubmit}
            />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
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
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
          {initial ? "Edit Transaction" : "Add Transaction"}
        </Dialog.Title>
        <Dialog.Close />
      </View>

      <ScrollView className="max-h-[380px]" keyboardShouldPersistTaps="handled">
        <View className="gap-4 pb-1">
          <Tabs
            value={type}
            onValueChange={(value) => setType(value as "expense" | "income")}
            variant="primary"
          >
            <Tabs.List className="w-full rounded-full bg-[#F5F5F7] p-1">
              <Tabs.Indicator
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-full bg-[#111827] shadow-none"
              />
              {(["expense", "income"] as const).map((t) => {
                const active = type === t;
                return (
                  <Tabs.Trigger
                    key={t}
                    value={t}
                    className="flex-1 items-center justify-center rounded-full py-2"
                  >
                    <Tabs.Label
                      className={`font-sans text-[13px] font-semibold capitalize ${
                        active ? "text-white" : "text-[#4B5563]"
                      }`}
                    >
                      {t}
                    </Tabs.Label>
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>
          </Tabs>

          <TextField className="gap-1.5">
            <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Amount</Text>
            <Input
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder="0.00"
              className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[16px] font-bold text-[#111827]"
            />
          </TextField>

          <TextField className="gap-1.5">
            <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Description</Text>
            <Input
              value={description}
              onChangeText={setDescription}
              placeholder="e.g. Trader Joe's, Monthly Rent"
              className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
            />
          </TextField>

          <View className="min-h-[136px] gap-2">
            <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Category</Text>
            {type === "expense" ? (
              <View className="flex-row flex-wrap gap-2">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <Chip
                      key={cat}
                      size="sm"
                      variant={active ? "primary" : "soft"}
                      onPress={() => setCategory(cat)}
                      className={`rounded-full px-3 py-1 ${
                        active ? "bg-[#111827]" : "bg-[#F5F5F7]"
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
                  );
                })}
              </View>
            ) : (
              <View className="flex-1 justify-center rounded-2xl bg-[#F8FAFC] px-4 py-3">
                <Text className="font-sans text-[13px] font-medium text-[#4B5563]">
                  Recorded automatically under Income.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <Button
        variant="primary"
        size="lg"
        onPress={() => void handleSave()}
        isDisabled={isSaving || parsePositive(amountText) <= 0 || !description.trim()}
        className="h-12 w-full rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[14px] font-semibold text-white">
          {isSaving ? "Saving..." : initial ? "Save Changes" : "Add Transaction"}
        </Button.Label>
      </Button>
    </View>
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
    <Dialog isOpen={visible} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-3xl bg-white p-5">
          {visible ? (
            <IncomeModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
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
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
          Add Income Source
        </Dialog.Title>
        <Dialog.Close />
      </View>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Source</Text>
        <Input
          value={source}
          onChangeText={setSource}
          placeholder="e.g. Salary, Freelance"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />
      </TextField>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Amount</Text>
        <Input
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          placeholder="0.00"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />
      </TextField>

      <View className="flex-row flex-wrap gap-2">
        {INCOME_FREQUENCIES.map((freq) => {
          const active = frequency === freq;
          return (
            <Chip
              key={freq}
              size="sm"
              variant={active ? "primary" : "soft"}
              onPress={() => setFrequency(freq)}
              className={`rounded-full px-3 py-1 ${active ? "bg-[#111827]" : "bg-[#F5F5F7]"}`}
            >
              <Chip.Label
                className={`font-sans text-[12px] capitalize ${
                  active ? "text-white" : "text-[#374151]"
                }`}
              >
                {freq}
              </Chip.Label>
            </Chip>
          );
        })}
      </View>

      <Button
        variant="primary"
        size="lg"
        onPress={() => void handleSave()}
        isDisabled={isSaving || !source.trim() || parsePositive(amountText) <= 0}
        className="h-12 rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[14px] font-semibold text-white">
          {isSaving ? "Saving..." : "Save Income"}
        </Button.Label>
      </Button>
    </View>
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
    <Dialog isOpen={visible} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-3xl bg-white p-5">
          {visible ? (
            <BudgetModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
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
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
          Set Monthly Budget
        </Dialog.Title>
        <Dialog.Close />
      </View>

      <View className="flex-row flex-wrap gap-2">
        {(["overall", ...EXPENSE_CATEGORIES] as const).map((cat) => {
          const active = category === cat;
          return (
            <Chip
              key={cat}
              size="sm"
              variant={active ? "primary" : "soft"}
              onPress={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 ${active ? "bg-[#111827]" : "bg-[#F5F5F7]"}`}
            >
              <Chip.Label
                className={`font-sans text-[12px] capitalize ${
                  active ? "text-white" : "text-[#374151]"
                }`}
              >
                {cat}
              </Chip.Label>
            </Chip>
          );
        })}
      </View>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Monthly Limit</Text>
        <Input
          value={limitText}
          onChangeText={setLimitText}
          keyboardType="numeric"
          placeholder="0.00"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />
      </TextField>

      <Button
        variant="primary"
        size="lg"
        onPress={() => void handleSave()}
        isDisabled={isSaving || parsePositive(limitText) <= 0}
        className="h-12 rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[14px] font-semibold text-white">
          {isSaving ? "Saving..." : "Save Budget"}
        </Button.Label>
      </Button>
    </View>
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
    <Dialog isOpen={visible} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-3xl bg-white p-5">
          {visible ? (
            <GoalModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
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
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
          Create Savings Goal
        </Dialog.Title>
        <Dialog.Close />
      </View>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Goal Title</Text>
        <Input
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Emergency Fund"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />
      </TextField>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Target Amount</Text>
        <Input
          value={targetText}
          onChangeText={setTargetText}
          keyboardType="numeric"
          placeholder="0.00"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />
      </TextField>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
          Already Saved (Optional)
        </Text>
        <Input
          value={initialText}
          onChangeText={setInitialText}
          keyboardType="numeric"
          placeholder="0.00"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
        />
      </TextField>

      <Button
        variant="primary"
        size="lg"
        onPress={() => void handleSave()}
        isDisabled={isSaving || !title.trim() || parsePositive(targetText) <= 0}
        className="h-12 rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[14px] font-semibold text-white">
          {isSaving ? "Creating..." : "Create Goal"}
        </Button.Label>
      </Button>
    </View>
  );
}

export function MajorExpenseModal({
  visible,
  isSaving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { category: string; amount: number }) => Promise<void>;
}) {
  return (
    <Dialog isOpen={visible} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-3xl bg-white p-5">
          {visible ? (
            <MajorExpenseModalBody isSaving={isSaving} onClose={onClose} onSubmit={onSubmit} />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

function MajorExpenseModalBody({
  isSaving,
  onClose,
  onSubmit,
}: {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: { category: string; amount: number }) => Promise<void>;
}) {
  const [category, setCategory] = useState("housing");
  const [amountText, setAmountText] = useState("");

  const handleSave = async () => {
    const amount = parsePositive(amountText);
    if (amount <= 0) return;
    await onSubmit({ category, amount });
    onClose();
  };

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
          Add Major Expense
        </Dialog.Title>
        <Dialog.Close />
      </View>

      <View className="flex-row flex-wrap gap-2">
        {EXPENSE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <Chip
              key={cat}
              size="sm"
              variant={active ? "primary" : "soft"}
              onPress={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 ${active ? "bg-[#111827]" : "bg-[#F5F5F7]"}`}
            >
              <Chip.Label
                className={`font-sans text-[12px] capitalize ${
                  active ? "text-white" : "text-[#374151]"
                }`}
              >
                {cat}
              </Chip.Label>
            </Chip>
          );
        })}
      </View>

      <TextField className="gap-1.5">
        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Monthly Amount</Text>
        <Input
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          placeholder="0.00"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold"
        />
      </TextField>

      <Button
        variant="primary"
        size="lg"
        onPress={() => void handleSave()}
        isDisabled={isSaving || parsePositive(amountText) <= 0}
        className="h-12 rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[14px] font-semibold text-white">
          {isSaving ? "Saving..." : "Save Major Expense"}
        </Button.Label>
      </Button>
    </View>
  );
}

import { Button, Chip, Input, PressableFeedback, Separator, Spinner } from "heroui-native";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { Bulb, ChartTrend, Wallet } from "reicon-react-native";
import type { ToolExecutionStep } from "../api/ai-chat";

const TOOL_LABELS: Record<string, string> = {
  webSearch: "Web Search",
  scrapeUrl: "Page Scrape",
  getFinancialSummary: "Financial Summary",
  getTransactions: "Transactions",
  createTransaction: "Add Transaction",
  updateTransaction: "Update Transaction",
  deleteTransaction: "Delete Transaction",
  getIncomeSources: "Income Sources",
  createIncome: "Add Income",
  updateIncome: "Update Income",
  deleteIncome: "Delete Income",
  getBudgetStatus: "Budget Check",
  upsertBudget: "Save Budget",
  deleteBudget: "Delete Budget",
  getSavingsGoals: "Savings Goals",
  createGoal: "Create Goal",
  updateGoal: "Update Goal",
  contributeToGoal: "Goal Contribution",
  deleteGoal: "Delete Goal",
  updateFinancialProfile: "Financial Profile",
  getAppSettings: "App Settings",
  updateAppSettings: "Update Settings",
  updateDisplayName: "Update Name",
  simulatePurchase: "Affordability Check",
  projectSavingsGoal: "Goal Projection",
  getNotifications: "Notifications",
  markNotificationsRead: "Read Alerts",
  requestConfirmation: "Confirmation",
  requestSelection: "Options",
  requestAmountInput: "Amount Input",
  showFinancialVisualCard: "Visual Summary",
  requestQuickTransaction: "Quick Transaction",
};

type AccentStyle = {
  bgClass: string;
  textClass: string;
  tag: string;
};

function getToolAccent(toolName: string, status: ToolExecutionStep["status"]): AccentStyle {
  if (status === "error" || toolName.startsWith("delete")) {
    return { bgClass: "bg-[#FEE2E2]", textClass: "text-[#DC2626]", tag: "Remove" };
  }
  if (toolName === "requestConfirmation") {
    return { bgClass: "bg-[#FEF09C]", textClass: "text-[#111827]", tag: "Confirm" };
  }
  if (toolName === "requestSelection") {
    return { bgClass: "bg-[#F3BAFF]", textClass: "text-[#111827]", tag: "Choice" };
  }
  if (
    toolName.startsWith("create") ||
    toolName.startsWith("update") ||
    toolName.startsWith("upsert") ||
    toolName.startsWith("contribute")
  ) {
    return { bgClass: "bg-[#B3F7D0]", textClass: "text-[#065F46]", tag: "Saved" };
  }
  return { bgClass: "bg-[#BFE3FF]", textClass: "text-[#1E3A8A]", tag: "Lookup" };
}

function formatToolLabel(toolName: string): string {
  return TOOL_LABELS[toolName] ?? toolName;
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function formatResultCount(count: number): string {
  return count === 1 ? "1 result" : `${count} results`;
}

function getCompactSummary(steps: ToolExecutionStep[]): string {
  const runningStep = steps.find((s) => s.status === "running");
  if (runningStep) {
    return `${formatToolLabel(runningStep.toolName)}…`;
  }

  if (steps.length === 1) {
    const only = steps[0];
    const label = formatToolLabel(only.toolName);
    if (only.status === "error") return `${label} · Failed`;
    if (only.confirmation?.resolved === "confirmed") return `${label} · Confirmed`;
    if (only.confirmation?.resolved === "cancelled") return `${label} · Cancelled`;
    if (only.selection?.resolved && only.selection.selectedLabels?.length) {
      return `Selected: ${only.selection.selectedLabels.join(", ")}`;
    }
    if (typeof only.resultCount === "number") {
      return `${label} · ${formatResultCount(only.resultCount)}`;
    }
    return `${label} · Done`;
  }

  return `Used ${steps.length} tools`;
}

function SelectionCard({
  step,
  isDisabled = false,
  onSubmit,
}: {
  step: ToolExecutionStep;
  isDisabled?: boolean;
  onSubmit?: (toolCallId: string, selectedLabels: string[]) => void;
}) {
  const selection = step.selection;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  if (!selection) return null;

  const isMultiple = selection.selectionMode === "multiple";
  const isResolved = submitted || Boolean(selection.resolved);
  const isLocked = isResolved || isDisabled;
  const resolvedSelectedIds =
    selection.resolved && selection.selectedLabels?.length
      ? selection.options
          .filter((opt) => selection.selectedLabels?.includes(opt.label))
          .map((opt) => opt.id)
      : selectedIds;

  const toggleOption = (id: string) => {
    if (isLocked) return;
    setSelectedIds((prev) => {
      if (isMultiple) {
        return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return prev.includes(id) ? [] : [id];
    });
  };

  const handleSubmit = () => {
    if (isLocked) return;
    const labels = selection.options
      .filter((opt) => resolvedSelectedIds.includes(opt.id))
      .map((opt) => opt.label);
    if (labels.length === 0) return;
    setSubmitted(true);
    onSubmit?.(step.toolCallId, labels);
  };

  return (
    <View
      pointerEvents={isLocked ? "none" : "auto"}
      style={{ shadowOpacity: 0, elevation: 0 }}
      className={`rounded-2xl p-3.5 shadow-none ${isMultiple ? "bg-[#F3BAFF]" : "bg-[#BFE3FF]"}`}
    >
      <Text className="font-sans text-[14px] font-bold text-[#111827]">{selection.title}</Text>
      {selection.description ? (
        <Text className="mt-0.5 font-sans text-[12px] leading-4 text-[#111827]/80">
          {selection.description}
        </Text>
      ) : null}

      <View className="mt-2.5 gap-1.5">
        {selection.options.map((opt) => {
          const isSelected = resolvedSelectedIds.includes(opt.id);
          return (
            <PressableFeedback
              key={opt.id}
              isDisabled={isLocked}
              onPress={isLocked ? undefined : () => toggleOption(opt.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: isLocked }}
              className={`overflow-hidden rounded-xl px-3 py-2.5 ${
                isSelected ? "bg-[#111827]" : "bg-white/85"
              } ${isResolved && !isSelected ? "opacity-55" : ""}`}
            >
              <PressableFeedback.Highlight />
              <View className="flex-row items-center justify-between gap-2.5">
                <View className="min-w-0 flex-1">
                  <Text
                    className={`font-sans text-[13px] font-semibold ${
                      isSelected ? "text-white" : "text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </Text>
                  {opt.description ? (
                    <Text
                      className={`mt-0.5 font-sans text-[11px] ${
                        isSelected ? "text-white/75" : "text-[#4B5563]"
                      }`}
                    >
                      {opt.description}
                    </Text>
                  ) : null}
                </View>

                <View
                  className={`h-4 w-4 shrink-0 items-center justify-center ${
                    isMultiple ? "rounded-md" : "rounded-full"
                  } ${isSelected ? "bg-[#B3F7D0]" : "border border-[#9CA3AF] bg-white"}`}
                >
                  {isSelected ? <View className="h-1.5 w-1.5 rounded-full bg-[#111827]" /> : null}
                </View>
              </View>
            </PressableFeedback>
          );
        })}
      </View>

      <Button
        variant="primary"
        size="sm"
        isDisabled={isLocked || resolvedSelectedIds.length === 0}
        onPress={handleSubmit}
        style={{ shadowOpacity: 0, elevation: 0 }}
        className={`mt-3 h-9 rounded-full bg-[#111827] shadow-none ${isLocked ? "opacity-55" : ""}`}
      >
        <Button.Label numberOfLines={1} className="font-sans text-[13px] font-semibold text-white">
          {isResolved
            ? "Sent"
            : isMultiple && resolvedSelectedIds.length > 0
              ? `Send (${resolvedSelectedIds.length})`
              : "Send"}
        </Button.Label>
      </Button>
    </View>
  );
}

const STEP_ICON_BGS = ["bg-[#F3BAFF]", "bg-[#FEF09C]", "bg-[#B3F7D0]", "bg-[#BFE3FF]"] as const;

function renderStepIcon(toolName: string) {
  if (
    toolName.startsWith("create") ||
    toolName.startsWith("update") ||
    toolName.startsWith("upsert") ||
    toolName.startsWith("contribute") ||
    toolName.includes("Transaction") ||
    toolName.includes("Income") ||
    toolName.includes("Budget")
  ) {
    return <Wallet size={17} color="#111827" />;
  }
  if (toolName === "webSearch" || toolName === "scrapeUrl" || toolName.includes("Goal")) {
    return <Bulb size={17} color="#111827" />;
  }
  return <ChartTrend size={17} color="#111827" />;
}

const QUICK_TX_CATEGORIES = [
  "groceries",
  "housing",
  "utilities",
  "shopping",
  "transportation",
  "subscriptions",
  "other",
] as const;

function AmountInputCard({
  step,
  isDisabled = false,
  onSubmit,
}: {
  step: ToolExecutionStep;
  isDisabled?: boolean;
  onSubmit?: (toolCallId: string, amount: number) => void;
}) {
  const cfg = step.amountInput;
  const [amountText, setAmountText] = useState("");
  const [localSubmitted, setLocalSubmitted] = useState<number | null>(null);
  if (!cfg) return null;

  const isResolved = Boolean(cfg.resolved || localSubmitted !== null);
  const isLocked = isResolved || isDisabled;
  const parsed = Number.parseFloat(amountText.replace(/[^0-9.]/g, ""));
  const validAmount = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;

  const handleSend = (amount: number) => {
    if (isLocked || amount <= 0) return;
    setLocalSubmitted(amount);
    onSubmit?.(step.toolCallId, amount);
  };

  return (
    <View pointerEvents={isLocked ? "none" : "auto"} className="rounded-2xl bg-[#FEF09C] p-3.5">
      <Text className="font-sans text-[14px] font-bold text-[#111827]">{cfg.title}</Text>
      {cfg.description ? (
        <Text className="mt-1 font-sans text-[12.5px] leading-4 text-[#374151]">
          {cfg.description}
        </Text>
      ) : null}

      <View className="mt-2.5 flex-row flex-wrap gap-1.5">
        {cfg.presets.map((preset) => (
          <Chip
            key={preset}
            size="sm"
            variant="soft"
            disabled={isLocked}
            onPress={() => {
              setAmountText(String(preset));
              handleSend(preset);
            }}
            className="rounded-full bg-white px-3 py-1"
          >
            <Chip.Label className="font-sans text-[12px] font-bold text-[#111827]">
              {cfg.currencySymbol}
              {preset.toLocaleString()}
            </Chip.Label>
          </Chip>
        ))}
      </View>

      <View className="mt-2.5 flex-row items-center gap-2">
        <Input
          value={
            isResolved && (cfg.submittedAmount ?? localSubmitted)
              ? String(cfg.submittedAmount ?? localSubmitted)
              : amountText
          }
          onChangeText={setAmountText}
          keyboardType="numeric"
          editable={!isLocked}
          placeholder={`Custom (${cfg.currencySymbol})`}
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="h-9 flex-1 rounded-full border border-[#E5E7EB] bg-white px-3 font-sans text-[13px] font-semibold text-[#111827] shadow-none"
        />
        <Button
          variant="primary"
          size="sm"
          isDisabled={isLocked || validAmount <= 0}
          onPress={() => handleSend(validAmount)}
          className="h-9 rounded-full bg-[#111827] px-4"
        >
          <Button.Label
            numberOfLines={1}
            className="font-sans text-[12.5px] font-semibold text-white"
          >
            {isResolved ? "Sent" : "Submit"}
          </Button.Label>
        </Button>
      </View>
    </View>
  );
}

function VisualFinanceCard({ step }: { step: ToolExecutionStep }) {
  const card = step.visualCard;
  if (!card) return null;

  return (
    <View className="rounded-2xl bg-[#F5F5F7] p-3.5">
      <Text className="font-sans text-[14px] font-bold text-[#111827]">{card.title}</Text>
      {card.subtitle ? (
        <Text className="mt-0.5 font-sans text-[12px] text-[#6B7280]">{card.subtitle}</Text>
      ) : null}

      <View className="mt-3 gap-2.5">
        {card.items.map((item) => {
          const pct =
            typeof item.percentage === "number"
              ? Math.min(100, Math.max(0, item.percentage))
              : item.limit && item.limit > 0
                ? Math.min(100, Math.round((item.amount / item.limit) * 100))
                : 0;
          const isOver = Boolean(item.isOver || (item.limit && item.amount > item.limit));
          return (
            <View key={item.label} className="gap-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-sans text-[12.5px] font-semibold capitalize text-[#111827]">
                  {item.label}
                </Text>
                <Text className="font-sans text-[12px] font-bold text-[#111827]">
                  {card.currencySymbol}
                  {item.amount.toLocaleString()}
                  {item.limit ? ` / ${card.currencySymbol}${item.limit.toLocaleString()}` : ""}
                </Text>
              </View>
              <View className="h-2 w-full overflow-hidden rounded-full bg-white">
                <View
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full ${isOver ? "bg-[#EB3B3B]" : "bg-[#111827]"}`}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function QuickTransactionCard({
  step,
  isDisabled = false,
  onSubmit,
}: {
  step: ToolExecutionStep;
  isDisabled?: boolean;
  onSubmit?: (
    toolCallId: string,
    payload: { type: "expense" | "income"; amount: number; category: string; description: string },
  ) => void;
}) {
  const cfg = step.quickTransaction;
  const [txType, setTxType] = useState<"expense" | "income">(cfg?.defaultType ?? "expense");
  const [amountText, setAmountText] = useState("");
  const [description, setDescription] = useState(cfg?.defaultDescription ?? "");
  const [category, setCategory] = useState(cfg?.defaultCategory ?? "groceries");
  const [localDone, setLocalDone] = useState(false);

  if (!cfg) return null;
  const isResolved = Boolean(cfg.resolved || localDone);
  const isLocked = isResolved || isDisabled;
  const parsed = Number.parseFloat(amountText.replace(/[^0-9.]/g, ""));
  const validAmount = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;

  const handleSave = () => {
    if (isLocked || validAmount <= 0 || !description.trim()) return;
    setLocalDone(true);
    onSubmit?.(step.toolCallId, {
      type: txType,
      amount: validAmount,
      category: txType === "income" ? "income" : category,
      description: description.trim(),
    });
  };

  return (
    <View
      pointerEvents={isLocked ? "none" : "auto"}
      className="gap-2.5 rounded-2xl bg-[#F5F5F7] p-3.5"
    >
      <Text className="font-sans text-[14px] font-bold text-[#111827]">{cfg.title}</Text>

      <View className="flex-row gap-1.5 rounded-full bg-white p-1">
        {(["expense", "income"] as const).map((t) => {
          const active = txType === t;
          return (
            <Pressable
              key={t}
              disabled={isLocked}
              onPress={() => setTxType(t)}
              className={`flex-1 items-center rounded-full py-1.5 ${
                active ? "bg-[#111827]" : "bg-transparent"
              }`}
            >
              <Text
                className={`font-sans text-[12px] font-semibold capitalize ${
                  active ? "text-white" : "text-[#6B7280]"
                }`}
              >
                {t}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row gap-2">
        <Input
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          editable={!isLocked}
          placeholder={`Amount (${cfg.currencySymbol})`}
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="h-9 w-28 rounded-xl border border-[#E5E7EB] bg-white px-2.5 font-sans text-[13px] font-bold text-[#111827] shadow-none"
        />
        <Input
          value={description}
          onChangeText={setDescription}
          editable={!isLocked}
          placeholder="Description"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="h-9 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-2.5 font-sans text-[13px] text-[#111827] shadow-none"
        />
      </View>

      {txType === "expense" ? (
        <View className="flex-row flex-wrap gap-1.5">
          {QUICK_TX_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Chip
                key={cat}
                size="sm"
                variant={active ? "primary" : "soft"}
                disabled={isLocked}
                onPress={() => setCategory(cat)}
                className={`rounded-full px-2.5 py-0.5 ${active ? "bg-[#111827]" : "bg-white"}`}
              >
                <Chip.Label
                  className={`font-sans text-[11px] capitalize ${
                    active ? "text-white" : "text-[#374151]"
                  }`}
                >
                  {cat}
                </Chip.Label>
              </Chip>
            );
          })}
        </View>
      ) : null}

      <Button
        variant="primary"
        size="sm"
        isDisabled={isLocked || validAmount <= 0 || !description.trim()}
        onPress={handleSave}
        className="h-9 rounded-full bg-[#111827]"
      >
        <Button.Label className="font-sans text-[12.5px] font-semibold text-white">
          {isResolved ? (cfg.submittedSummary ?? "Saved") : "Save Transaction"}
        </Button.Label>
      </Button>
    </View>
  );
}

export function ToolExecutionCard({
  steps,
  section = "all",
  isDisabled = false,
  onConfirmAction,
  onSelectOptions,
  onSubmitAmount,
  onSubmitQuickTransaction,
}: {
  steps: ToolExecutionStep[];
  section?: "tools" | "interactive" | "all";
  isDisabled?: boolean;
  onConfirmAction?: (toolCallId: string, approved: boolean) => void;
  onSelectOptions?: (toolCallId: string, selectedLabels: string[]) => void;
  onSubmitAmount?: (toolCallId: string, amount: number) => void;
  onSubmitQuickTransaction?: (
    toolCallId: string,
    payload: { type: "expense" | "income"; amount: number; category: string; description: string },
  ) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [localDecisions, setLocalDecisions] = useState<Record<string, "confirmed" | "cancelled">>(
    {},
  );

  if (steps.length === 0) {
    return null;
  }

  const awaitingConfirmationSteps = steps.filter(
    (step) => step.status === "awaiting_confirmation" && step.confirmation,
  );
  const awaitingSelectionSteps = steps.filter(
    (step) => step.status === "awaiting_selection" && step.selection,
  );
  const awaitingAmountSteps = steps.filter(
    (step) => step.status === "awaiting_amount_input" && step.amountInput,
  );
  const visualCardSteps = steps.filter((step) => Boolean(step.visualCard));
  const awaitingQuickTxSteps = steps.filter(
    (step) => step.status === "awaiting_quick_transaction" && step.quickTransaction,
  );
  const regularSteps = steps.filter(
    (step) =>
      step.status !== "awaiting_confirmation" &&
      step.status !== "awaiting_selection" &&
      step.status !== "awaiting_amount_input" &&
      step.status !== "awaiting_quick_transaction" &&
      !step.visualCard,
  );

  const showTools = (section === "all" || section === "tools") && regularSteps.length > 0;
  const showInteractive =
    (section === "all" || section === "interactive") &&
    (awaitingConfirmationSteps.length > 0 ||
      awaitingSelectionSteps.length > 0 ||
      awaitingAmountSteps.length > 0 ||
      visualCardSteps.length > 0 ||
      awaitingQuickTxSteps.length > 0);

  if (!showTools && !showInteractive) {
    return null;
  }

  const isRunning = regularSteps.some((step) => step.status === "running");
  const latestStep = regularSteps[regularSteps.length - 1];
  const pillAccent = latestStep
    ? getToolAccent(latestStep.toolName, latestStep.status)
    : { bgClass: "bg-[#B3F7D0]", textClass: "text-[#065F46]", tag: "Done" };

  return (
    <View className="gap-2">
      {showTools ? (
        <View
          className={
            expanded
              ? "rounded-3xl bg-[#F5F5F7] p-2.5"
              : "self-start rounded-full bg-[#F5F5F7] p-1.5"
          }
        >
          <PressableFeedback
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Toggle tool execution steps"
            className="overflow-hidden rounded-full px-1 py-0.5"
          >
            <PressableFeedback.Highlight />
            <View className="flex-row items-center justify-between gap-2.5">
              <View className={`${expanded ? "min-w-0 flex-1 " : ""}flex-row items-center gap-2`}>
                {isRunning ? (
                  <Spinner size="sm" color="#111827" />
                ) : (
                  <View
                    className={`h-7 w-7 shrink-0 items-center justify-center rounded-full ${pillAccent.bgClass}`}
                  >
                    <Text className="font-sans text-[12px] font-bold text-[#111827]">
                      {regularSteps.length}
                    </Text>
                  </View>
                )}
                <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                  {expanded && regularSteps.length > 1
                    ? "Used tools"
                    : getCompactSummary(regularSteps)}
                </Text>
              </View>

              <View className="h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/5">
                <Text className="font-sans text-[10px] font-bold text-[#111827]">
                  {expanded ? "▲" : "▼"}
                </Text>
              </View>
            </View>
          </PressableFeedback>

          {expanded ? (
            <View className="mt-2 gap-1.5">
              {regularSteps.map((step, index) => {
                const resolvedConfirm = step.confirmation?.resolved;
                const resolvedSelect = step.selection?.resolved;
                const iconBg = STEP_ICON_BGS[index % STEP_ICON_BGS.length];

                const isZeroResult = typeof step.resultCount === "number" && step.resultCount === 0;
                const statusBg =
                  step.status === "error"
                    ? "bg-[#FEE2E2]"
                    : step.status === "running" || resolvedConfirm === "cancelled" || isZeroResult
                      ? "bg-[#F3F4F6]"
                      : "bg-[#B3F7D0]/60";
                const statusText =
                  step.status === "error"
                    ? "text-[#DC2626]"
                    : step.status === "running" || resolvedConfirm === "cancelled" || isZeroResult
                      ? "text-[#6B7280]"
                      : "text-[#059669]";

                return (
                  <View key={step.toolCallId} className="rounded-2xl bg-white px-2.5 py-2">
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                        <View
                          className={`h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                        >
                          {renderStepIcon(step.toolName)}
                        </View>
                        <Text
                          className="min-w-0 flex-1 font-sans text-[13px] font-semibold text-[#111827]"
                          numberOfLines={1}
                        >
                          {formatToolLabel(step.toolName)}
                        </Text>
                      </View>

                      <View className={`shrink-0 rounded-full px-2.5 py-1 ${statusBg}`}>
                        {step.status === "running" ? (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            Running
                          </Text>
                        ) : step.status === "error" ? (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            Failed
                          </Text>
                        ) : resolvedConfirm === "cancelled" ? (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            Cancelled
                          </Text>
                        ) : resolvedConfirm === "confirmed" ? (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            Confirmed
                          </Text>
                        ) : resolvedSelect ? (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            Sent
                          </Text>
                        ) : (
                          <Text className={`font-sans text-[11px] font-semibold ${statusText}`}>
                            {typeof step.resultCount === "number"
                              ? formatResultCount(step.resultCount)
                              : "Done"}
                          </Text>
                        )}
                      </View>
                    </View>

                    {step.errorText ? (
                      <Text className="mt-1 pl-11 font-sans text-[11px] text-[#DC2626]">
                        {step.errorText}
                      </Text>
                    ) : null}

                    {step.sources && step.sources.length > 0 ? (
                      <View className="mt-1.5 gap-1 pl-11 pt-1">
                        <Separator className="mb-1 bg-[#E5E7EB]" />
                        {step.sources.map((source) => (
                          <Pressable
                            key={source.url}
                            onPress={() => void Linking.openURL(source.url)}
                            className="active:opacity-70"
                          >
                            <Text
                              className="font-sans text-[11px] font-medium text-[#0047FF]"
                              numberOfLines={1}
                            >
                              {source.title
                                ? `${source.title} (${formatHostname(source.url)})`
                                : source.url}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {showInteractive
        ? awaitingConfirmationSteps.map((step) => {
            const conf = step.confirmation;
            if (!conf) return null;
            const isDestructive = conf.tone === "destructive";
            const decision = conf.resolved ?? localDecisions[step.toolCallId];
            const isResolved = Boolean(decision);
            const isLocked = isResolved || isDisabled;
            const isConfirmed = decision === "confirmed";
            const isCancelled = decision === "cancelled";

            const handleConfirm = (approved: boolean) => {
              if (isLocked) return;
              setLocalDecisions((prev) => ({
                ...prev,
                [step.toolCallId]: approved ? "confirmed" : "cancelled",
              }));
              onConfirmAction?.(step.toolCallId, approved);
            };

            return (
              <View
                key={step.toolCallId}
                pointerEvents={isLocked ? "none" : "auto"}
                style={{ shadowOpacity: 0, elevation: 0 }}
                className={`rounded-2xl p-3.5 shadow-none ${
                  isDestructive ? "bg-[#FEE2E2]" : "bg-[#FEF09C]"
                }`}
              >
                <Text
                  className={`font-sans text-[14px] font-bold ${
                    isDestructive ? "text-[#DC2626]" : "text-[#111827]"
                  }`}
                >
                  {conf.title ?? "Confirm action"}
                </Text>

                <Text className="mt-1 font-sans text-[13px] font-medium leading-5 text-[#111827]">
                  {conf.message ?? conf.actionSummary}
                </Text>

                <View className="mt-3 flex-row items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    isDisabled={isLocked}
                    onPress={isLocked ? undefined : () => handleConfirm(false)}
                    style={{ shadowOpacity: 0, elevation: 0 }}
                    className={`h-9 flex-1 rounded-full bg-white/90 shadow-none ${
                      isConfirmed ? "opacity-45" : isCancelled ? "opacity-75" : ""
                    }`}
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[13px] font-semibold text-[#111827]"
                    >
                      {isCancelled ? "Cancelled" : "Cancel"}
                    </Button.Label>
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    isDisabled={isLocked}
                    onPress={isLocked ? undefined : () => handleConfirm(true)}
                    style={{ shadowOpacity: 0, elevation: 0 }}
                    className={`h-9 flex-1 rounded-full shadow-none ${
                      isDestructive ? "bg-[#EB3B3B]" : "bg-[#111827]"
                    } ${isCancelled ? "opacity-45" : isConfirmed ? "opacity-75" : ""}`}
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[13px] font-semibold text-white"
                    >
                      {isConfirmed
                        ? isDestructive
                          ? "Deleted"
                          : "Confirmed"
                        : isDestructive
                          ? "Delete"
                          : "Confirm"}
                    </Button.Label>
                  </Button>
                </View>
              </View>
            );
          })
        : null}

      {showInteractive
        ? awaitingSelectionSteps.map((step) => (
            <SelectionCard
              key={step.toolCallId}
              step={step}
              isDisabled={isDisabled}
              onSubmit={onSelectOptions}
            />
          ))
        : null}

      {showInteractive
        ? awaitingAmountSteps.map((step) => (
            <AmountInputCard
              key={step.toolCallId}
              step={step}
              isDisabled={isDisabled}
              onSubmit={onSubmitAmount}
            />
          ))
        : null}

      {showInteractive
        ? visualCardSteps.map((step) => <VisualFinanceCard key={step.toolCallId} step={step} />)
        : null}

      {showInteractive
        ? awaitingQuickTxSteps.map((step) => (
            <QuickTransactionCard
              key={step.toolCallId}
              step={step}
              isDisabled={isDisabled}
              onSubmit={onSubmitQuickTransaction}
            />
          ))
        : null}
    </View>
  );
}

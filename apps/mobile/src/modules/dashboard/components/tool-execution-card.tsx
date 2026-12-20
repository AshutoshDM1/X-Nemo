import { Button, PressableFeedback, Separator, Spinner } from "heroui-native";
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
  requestConfirmation: "Confirmation",
  requestSelection: "Options",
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
  onSubmit,
}: {
  step: ToolExecutionStep;
  onSubmit?: (toolCallId: string, selectedLabels: string[]) => void;
}) {
  const selection = step.selection;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  if (!selection) return null;

  const isMultiple = selection.selectionMode === "multiple";
  const isResolved = submitted || Boolean(selection.resolved);
  const resolvedSelectedIds =
    selection.resolved && selection.selectedLabels?.length
      ? selection.options
          .filter((opt) => selection.selectedLabels?.includes(opt.label))
          .map((opt) => opt.id)
      : selectedIds;

  const toggleOption = (id: string) => {
    if (isResolved) return;
    setSelectedIds((prev) => {
      if (isMultiple) {
        return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return prev.includes(id) ? [] : [id];
    });
  };

  const handleSubmit = () => {
    if (isResolved) return;
    const labels = selection.options
      .filter((opt) => resolvedSelectedIds.includes(opt.id))
      .map((opt) => opt.label);
    if (labels.length === 0) return;
    setSubmitted(true);
    onSubmit?.(step.toolCallId, labels);
  };

  return (
    <View
      pointerEvents={isResolved ? "none" : "auto"}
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
              isDisabled={isResolved}
              onPress={isResolved ? undefined : () => toggleOption(opt.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: isResolved }}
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
        isDisabled={isResolved || resolvedSelectedIds.length === 0}
        onPress={handleSubmit}
        style={{ shadowOpacity: 0, elevation: 0 }}
        className={`mt-3 h-9 rounded-full bg-[#111827] shadow-none ${isResolved ? "opacity-55" : ""}`}
      >
        <Button.Label className="font-sans text-[13px] font-semibold text-white">
          {isResolved
            ? "Sent"
            : isMultiple && resolvedSelectedIds.length > 0
              ? `${selection.submitLabel ?? "Send"} (${resolvedSelectedIds.length})`
              : (selection.submitLabel ?? "Send")}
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

export function ToolExecutionCard({
  steps,
  section = "all",
  onConfirmAction,
  onSelectOptions,
}: {
  steps: ToolExecutionStep[];
  section?: "tools" | "interactive" | "all";
  onConfirmAction?: (toolCallId: string, approved: boolean) => void;
  onSelectOptions?: (toolCallId: string, selectedLabels: string[]) => void;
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
  const regularSteps = steps.filter(
    (step) => step.status !== "awaiting_confirmation" && step.status !== "awaiting_selection",
  );

  const showTools = (section === "all" || section === "tools") && regularSteps.length > 0;
  const showInteractive =
    (section === "all" || section === "interactive") &&
    (awaitingConfirmationSteps.length > 0 || awaitingSelectionSteps.length > 0);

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
            const isConfirmed = decision === "confirmed";
            const isCancelled = decision === "cancelled";

            const handleConfirm = (approved: boolean) => {
              if (isResolved) return;
              setLocalDecisions((prev) => ({
                ...prev,
                [step.toolCallId]: approved ? "confirmed" : "cancelled",
              }));
              onConfirmAction?.(step.toolCallId, approved);
            };

            return (
              <View
                key={step.toolCallId}
                pointerEvents={isResolved ? "none" : "auto"}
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
                    isDisabled={isResolved}
                    onPress={isResolved ? undefined : () => handleConfirm(false)}
                    style={{ shadowOpacity: 0, elevation: 0 }}
                    className={`h-9 flex-1 rounded-full bg-white/90 shadow-none ${
                      isConfirmed ? "opacity-45" : isCancelled ? "opacity-75" : ""
                    }`}
                  >
                    <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                      {isCancelled ? "Cancelled" : (conf.cancelLabel ?? "Cancel")}
                    </Button.Label>
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    isDisabled={isResolved}
                    onPress={isResolved ? undefined : () => handleConfirm(true)}
                    style={{ shadowOpacity: 0, elevation: 0 }}
                    className={`h-9 flex-1 rounded-full shadow-none ${
                      isDestructive ? "bg-[#EB3B3B]" : "bg-[#111827]"
                    } ${isCancelled ? "opacity-45" : isConfirmed ? "opacity-75" : ""}`}
                  >
                    <Button.Label className="font-sans text-[13px] font-semibold text-white">
                      {isConfirmed ? "Confirmed" : (conf.confirmLabel ?? "Confirm")}
                    </Button.Label>
                  </Button>
                </View>
              </View>
            );
          })
        : null}

      {showInteractive
        ? awaitingSelectionSteps.map((step) => (
            <SelectionCard key={step.toolCallId} step={step} onSubmit={onSelectOptions} />
          ))
        : null}
    </View>
  );
}

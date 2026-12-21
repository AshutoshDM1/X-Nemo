import { useCallback, useEffect, useRef, useState } from "react";
import { useFinanceStore } from "@/modules/finance";
import { useNotificationsStore } from "@/modules/notifications";
import { getCurrencySymbol } from "@/modules/transactions/utils/formatters";

function getActiveCurrencySymbol(): string {
  return getCurrencySymbol(useFinanceStore.getState().summary?.currency);
}

import {
  type ChatMessageItem,
  streamNemoChat,
  type ToolExecutionStep,
  type ToolSelectionOption,
} from "../api/ai-chat";
import {
  type ConversationItem,
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
} from "../api/conversations";

const SILENT_TOOLS = new Set(["saveMemory", "updateMemory", "deleteMemory", "suggestQuickReplies"]);
const MAX_CHAT_HISTORY_WINDOW = 30;
const TOOL_INACTIVITY_TIMEOUT_MS = 22_000;

function extractQueryOrTarget(input: unknown): string | undefined {
  if (!input || typeof input !== "object") return undefined;
  const record = input as Record<string, unknown>;
  if (typeof record.query === "string" && record.query.trim()) {
    return record.query.trim();
  }
  if (Array.isArray(record.urls)) {
    const urls = record.urls.filter((item): item is string => typeof item === "string");
    if (urls.length > 0) {
      return urls.join(", ");
    }
  }
  const parts: string[] = [];
  if (typeof record.month === "string" && record.month.trim()) parts.push(record.month.trim());
  if (typeof record.category === "string" && record.category.trim()) {
    parts.push(record.category.trim());
  }
  if (typeof record.period === "string" && record.period.trim()) {
    parts.push(record.period.replace(/_/g, " "));
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

function extractOutputDetails(output: unknown): {
  resultCount?: number;
  summary?: string;
  mutated?: boolean;
  requiresConfirmation?: boolean;
  confirmation?: ToolExecutionStep["confirmation"];
  requiresSelection?: boolean;
  selection?: ToolExecutionStep["selection"];
  requiresAmountInput?: boolean;
  amountInput?: ToolExecutionStep["amountInput"];
  visualCard?: ToolExecutionStep["visualCard"];
  requiresQuickTransaction?: boolean;
  quickTransaction?: ToolExecutionStep["quickTransaction"];
  quickReplies?: string[];
  sources?: Array<{ title?: string; url: string }>;
} {
  if (!output || typeof output !== "object") return {};
  const record = output as Record<string, unknown>;

  if (record.requiresAmountInput === true && typeof record.title === "string") {
    const presets = Array.isArray(record.presets)
      ? record.presets.filter((n): n is number => typeof n === "number" && n > 0)
      : [500, 1000, 2500];
    return {
      requiresAmountInput: true,
      amountInput: {
        title: record.title,
        description: typeof record.description === "string" ? record.description : undefined,
        currencySymbol:
          typeof record.currencySymbol === "string"
            ? record.currencySymbol
            : getActiveCurrencySymbol(),
        presets,
        submitLabel: typeof record.submitLabel === "string" ? record.submitLabel : undefined,
      },
    };
  }

  if (
    record.uiType === "visual_card" &&
    record.visualCard &&
    typeof record.visualCard === "object"
  ) {
    const vc = record.visualCard as Record<string, unknown>;
    if (typeof vc.title === "string" && Array.isArray(vc.items)) {
      return {
        visualCard: {
          title: vc.title,
          subtitle: typeof vc.subtitle === "string" ? vc.subtitle : undefined,
          mode: vc.mode === "budgets" ? "budgets" : "breakdown",
          currencySymbol:
            typeof vc.currencySymbol === "string" ? vc.currencySymbol : getActiveCurrencySymbol(),
          items: vc.items as NonNullable<ToolExecutionStep["visualCard"]>["items"],
        },
      };
    }
  }

  if (record.requiresQuickTransaction === true && typeof record.title === "string") {
    return {
      requiresQuickTransaction: true,
      quickTransaction: {
        title: record.title,
        defaultType: record.defaultType === "income" ? "income" : "expense",
        defaultCategory:
          typeof record.defaultCategory === "string" ? record.defaultCategory : "groceries",
        defaultDescription:
          typeof record.defaultDescription === "string" ? record.defaultDescription : "",
        currencySymbol:
          typeof record.currencySymbol === "string"
            ? record.currencySymbol
            : getActiveCurrencySymbol(),
      },
    };
  }

  if (record.uiType === "quick_replies" && Array.isArray(record.quickReplies)) {
    const quickReplies = record.quickReplies.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
    if (quickReplies.length > 0) {
      return { quickReplies };
    }
  }

  if (record.requiresConfirmation === true && typeof record.actionSummary === "string") {
    return {
      requiresConfirmation: true,
      confirmation: {
        title: typeof record.title === "string" ? record.title : undefined,
        message: typeof record.message === "string" ? record.message : undefined,
        actionSummary: record.actionSummary,
        actionType: typeof record.actionType === "string" ? record.actionType : undefined,
        targetId: typeof record.targetId === "string" ? record.targetId : undefined,
        confirmLabel: typeof record.confirmLabel === "string" ? record.confirmLabel : undefined,
        cancelLabel: typeof record.cancelLabel === "string" ? record.cancelLabel : undefined,
        tone: record.tone === "destructive" ? "destructive" : "default",
      },
    };
  }

  if (
    record.requiresSelection === true &&
    typeof record.title === "string" &&
    Array.isArray(record.options)
  ) {
    const options: ToolSelectionOption[] = record.options
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const opt = item as Record<string, unknown>;
        if (typeof opt.id !== "string" || typeof opt.label !== "string") return null;
        return {
          id: opt.id,
          label: opt.label,
          ...(typeof opt.description === "string" ? { description: opt.description } : {}),
        };
      })
      .filter((item): item is ToolSelectionOption => Boolean(item));

    if (options.length > 0) {
      return {
        requiresSelection: true,
        selection: {
          title: record.title,
          description: typeof record.description === "string" ? record.description : undefined,
          selectionMode: record.selectionMode === "multiple" ? "multiple" : "single",
          options,
          submitLabel: typeof record.submitLabel === "string" ? record.submitLabel : undefined,
        },
      };
    }
  }

  const summary = typeof record.summary === "string" ? record.summary : undefined;
  const mutated = record.mutated === true;

  if (Array.isArray(record.results)) {
    const sources: Array<{ title?: string; url: string }> = [];
    for (const item of record.results) {
      if (item && typeof item === "object") {
        const entry = item as Record<string, unknown>;
        if (typeof entry.url === "string") {
          sources.push({
            title: typeof entry.title === "string" ? entry.title : undefined,
            url: entry.url,
          });
        }
      }
    }

    return {
      resultCount: record.results.length,
      sources: sources.slice(0, 5),
      summary,
      mutated,
    };
  }

  for (const key of ["transactions", "incomes", "budgets", "goals", "notifications"] as const) {
    const list = record[key];
    if (Array.isArray(list)) {
      return { resultCount: list.length, summary, mutated };
    }
  }

  return { summary, mutated };
}

function upsertToolStep(
  steps: ToolExecutionStep[] | undefined,
  nextStep: ToolExecutionStep,
): ToolExecutionStep[] {
  const existing = steps ?? [];
  const idx = existing.findIndex((s) => s.toolCallId === nextStep.toolCallId);
  if (idx === -1) {
    return [...existing, nextStep];
  }
  return existing.map((step, i) => (i === idx ? { ...step, ...nextStep } : step));
}

export function useNemoChat(isAuthenticated: boolean, options?: { mode?: "chat" | "voice" }) {
  const chatMode = options?.mode;
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const hasRunningTool = messages.some((msg) =>
    msg.toolSteps?.some((step) => step.status === "running"),
  );

  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }
    setIsLoadingHistory(true);
    try {
      const items = await listConversations();
      setConversations(items);
    } catch (err) {
      console.warn("Failed to load conversation history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshConversations();
  }, [refreshConversations]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((msg) => {
        if (!msg.toolSteps?.some((step) => step.status === "running")) {
          return msg;
        }
        return {
          ...msg,
          toolSteps: msg.toolSteps.map((step) =>
            step.status === "running"
              ? { ...step, status: "error", errorText: "Stopped by user." }
              : step,
          ),
        };
      }),
    );
  }, []);

  const resetChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setActiveConversationId(null);
    setMessages([]);
    setIsStreaming(false);
    setError(null);
  }, []);

  const selectConversation = useCallback(async (conversationId: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setError(null);
    setIsLoadingMessages(true);

    try {
      const data = await getConversation(conversationId);
      setActiveConversationId(data.conversation.id);
      setMessages(
        data.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.content,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load conversation.");
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  const removeConversation = useCallback(
    async (conversationId: string) => {
      try {
        await deleteConversation(conversationId);
        setConversations((prev) => prev.filter((item) => item.id !== conversationId));
        if (activeConversationId === conversationId) {
          resetChat();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to delete conversation.");
      }
    },
    [activeConversationId, resetChat],
  );

  const runAssistantStream = useCallback(
    async (historyMessages: ChatMessageItem[]) => {
      const assistantId = `a-${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessageItem = {
        id: assistantId,
        role: "assistant",
        text: "",
      };

      setMessages([...historyMessages, assistantPlaceholder]);
      setError(null);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
      let timedOut = false;

      const resetInactivityTimer = () => {
        if (inactivityTimer) clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, TOOL_INACTIVITY_TIMEOUT_MS);
      };

      try {
        let targetConversationId = activeConversationId;
        if (!targetConversationId && isAuthenticated) {
          const created = await createConversation();
          targetConversationId = created.id;
          setActiveConversationId(created.id);
        }

        let currentStep = 0;
        resetInactivityTimer();

        await streamNemoChat({
          messages: historyMessages.slice(-MAX_CHAT_HISTORY_WINDOW),
          conversationId: targetConversationId,
          mode: chatMode,
          signal: controller.signal,
          onStepStart: () => {
            resetInactivityTimer();
            currentStep += 1;
          },
          onToolStart: ({ toolCallId, toolName }) => {
            resetInactivityTimer();
            if (SILENT_TOOLS.has(toolName)) return;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? {
                      ...msg,
                      toolSteps: upsertToolStep(msg.toolSteps, {
                        toolCallId,
                        toolName,
                        stepNumber: Math.max(1, currentStep),
                        status: "running",
                      }),
                    }
                  : msg,
              ),
            );
          },
          onToolInput: ({ toolCallId, toolName, input }) => {
            resetInactivityTimer();
            if (SILENT_TOOLS.has(toolName)) return;
            const queryOrTarget = extractQueryOrTarget(input);
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? {
                      ...msg,
                      toolSteps: upsertToolStep(msg.toolSteps, {
                        toolCallId,
                        toolName,
                        stepNumber: Math.max(1, currentStep),
                        status: "running",
                        ...(queryOrTarget ? { queryOrTarget } : {}),
                      }),
                    }
                  : msg,
              ),
            );
          },
          onToolOutput: ({ toolCallId, output }) => {
            resetInactivityTimer();
            const details = extractOutputDetails(output);
            if (details.mutated) {
              void useFinanceStore.getState().refreshAll();
              void useNotificationsStore.getState().refreshNotifications();
            }
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id !== assistantId) return msg;
                const existingSteps = msg.toolSteps ?? [];
                const alreadyHasPendingConfirmation = existingSteps.some(
                  (s) =>
                    s.toolCallId !== toolCallId &&
                    s.status === "awaiting_confirmation" &&
                    !s.confirmation?.resolved,
                );
                const ignoreDuplicateConfirm = Boolean(
                  details.requiresConfirmation && alreadyHasPendingConfirmation,
                );
                return {
                  ...msg,
                  ...(details.quickReplies ? { quickReplies: details.quickReplies } : {}),
                  toolSteps: ignoreDuplicateConfirm
                    ? existingSteps.filter((s) => s.toolCallId !== toolCallId)
                    : existingSteps.map((step) =>
                        step.toolCallId === toolCallId
                          ? {
                              ...step,
                              status: details.requiresConfirmation
                                ? "awaiting_confirmation"
                                : details.requiresSelection
                                  ? "awaiting_selection"
                                  : details.requiresAmountInput
                                    ? "awaiting_amount_input"
                                    : details.requiresQuickTransaction
                                      ? "awaiting_quick_transaction"
                                      : "completed",
                              resultCount: details.resultCount,
                              summary: details.summary,
                              sources: details.sources,
                              confirmation: details.confirmation ?? step.confirmation,
                              selection: details.selection ?? step.selection,
                              amountInput: details.amountInput ?? step.amountInput,
                              visualCard: details.visualCard ?? step.visualCard,
                              quickTransaction: details.quickTransaction ?? step.quickTransaction,
                            }
                          : step,
                      ),
                };
              }),
            );
          },
          onToolError: ({ toolCallId, errorText }) => {
            resetInactivityTimer();
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id !== assistantId) return msg;
                return {
                  ...msg,
                  toolSteps: (msg.toolSteps ?? []).map((step) =>
                    step.toolCallId === toolCallId
                      ? {
                          ...step,
                          status: "error",
                          errorText: errorText ?? "Tool execution failed.",
                        }
                      : step,
                  ),
                };
              }),
            );
          },
          onDelta: (delta) => {
            resetInactivityTimer();
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId ? { ...msg, text: msg.text + delta } : msg,
              ),
            );
          },
        });

        if (isAuthenticated) {
          void refreshConversations();
        }
      } catch (err) {
        const isAbort = err instanceof Error && err.name === "AbortError";
        if (timedOut) {
          setError("A tool took too long to respond and timed out. Please try again.");
        } else if (!isAbort) {
          setError(err instanceof Error ? err.message : "Failed to get response from Nemo.");
        }
        if (timedOut || !isAbort) {
          setMessages((prev) =>
            prev.filter(
              (msg) => !(msg.id === assistantId && msg.text.length === 0 && !msg.toolSteps?.length),
            ),
          );
        }
      } finally {
        if (inactivityTimer) clearTimeout(inactivityTimer);
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id !== assistantId) return msg;
            if (!msg.toolSteps?.some((step) => step.status === "running")) return msg;
            return {
              ...msg,
              toolSteps: msg.toolSteps.map((step) =>
                step.status === "running"
                  ? {
                      ...step,
                      status: "error",
                      errorText: timedOut
                        ? "Tool timed out."
                        : "Tool did not complete before the response ended.",
                    }
                  : step,
              ),
            };
          }),
        );
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [activeConversationId, chatMode, isAuthenticated, refreshConversations],
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || isStreaming || hasRunningTool) return;

      const userMessage: ChatMessageItem = {
        id: `u-${Date.now()}`,
        role: "user",
        text: content,
      };
      await runAssistantStream([...messages, userMessage]);
    },
    [hasRunningTool, isStreaming, messages, runAssistantStream],
  );

  const retryLastMessage = useCallback(async () => {
    if (isStreaming || hasRunningTool || messages.length === 0) return;
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf("user");
    if (lastUserIdx < 0) return;
    const historyUpToLastUser = messages.slice(0, lastUserIdx + 1);
    await runAssistantStream(historyUpToLastUser);
  }, [hasRunningTool, isStreaming, messages, runAssistantStream]);

  const respondToConfirmation = useCallback(
    async (messageId: string, toolCallId: string, approved: boolean) => {
      if (isStreaming || hasRunningTool) return;
      let actionSummary = "this action";
      let targetId: string | undefined;
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          return {
            ...msg,
            toolSteps: (msg.toolSteps ?? []).map((step) => {
              if (step.toolCallId !== toolCallId) return step;
              if (step.confirmation?.actionSummary) {
                actionSummary = step.confirmation.actionSummary;
              }
              if (step.confirmation?.targetId) {
                targetId = step.confirmation.targetId;
              }
              return {
                ...step,
                confirmation: {
                  ...step.confirmation,
                  actionSummary: step.confirmation?.actionSummary ?? actionSummary,
                  resolved: approved ? "confirmed" : "cancelled",
                },
              };
            }),
          };
        }),
      );

      const idSuffix = targetId ? ` (id: ${targetId})` : "";
      const prompt = approved
        ? `Confirmed. Please proceed immediately (with confirmed=true): ${actionSummary}${idSuffix}`
        : `Cancelled. Do not proceed with: ${actionSummary}`;
      await sendMessage(prompt);
    },
    [hasRunningTool, isStreaming, sendMessage],
  );

  const respondToSelection = useCallback(
    async (messageId: string, toolCallId: string, selectedLabels: string[]) => {
      if (selectedLabels.length === 0 || isStreaming || hasRunningTool) return;

      let selectionTitle = "Selection";
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          return {
            ...msg,
            toolSteps: (msg.toolSteps ?? []).map((step) => {
              if (step.toolCallId !== toolCallId || !step.selection) return step;
              selectionTitle = step.selection.title;
              return {
                ...step,
                selection: {
                  ...step.selection,
                  selectedLabels,
                  resolved: true,
                },
              };
            }),
          };
        }),
      );

      const prompt =
        selectedLabels.length === 1
          ? `Selected for "${selectionTitle}": ${selectedLabels[0]}`
          : `Selected for "${selectionTitle}": ${selectedLabels.join(", ")}`;
      await sendMessage(prompt);
    },
    [hasRunningTool, isStreaming, sendMessage],
  );

  const respondToAmountInput = useCallback(
    async (messageId: string, toolCallId: string, amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0 || isStreaming || hasRunningTool) return;

      let title = "Amount";
      let symbol = getActiveCurrencySymbol();
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          return {
            ...msg,
            toolSteps: (msg.toolSteps ?? []).map((step) => {
              if (step.toolCallId !== toolCallId || !step.amountInput) return step;
              title = step.amountInput.title;
              symbol = step.amountInput.currencySymbol;
              return {
                ...step,
                amountInput: {
                  ...step.amountInput,
                  submittedAmount: amount,
                  resolved: true,
                },
              };
            }),
          };
        }),
      );

      await sendMessage(`Entered amount for "${title}": ${symbol}${amount}`);
    },
    [hasRunningTool, isStreaming, sendMessage],
  );

  const respondToQuickTransaction = useCallback(
    async (
      messageId: string,
      toolCallId: string,
      payload: {
        type: "expense" | "income";
        amount: number;
        category: string;
        description: string;
      },
    ) => {
      if (payload.amount <= 0 || !payload.description.trim() || isStreaming || hasRunningTool) {
        return;
      }
      let symbol = getActiveCurrencySymbol();
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== messageId) return msg;
          return {
            ...msg,
            toolSteps: (msg.toolSteps ?? []).map((step) => {
              if (step.toolCallId !== toolCallId || !step.quickTransaction) return step;
              symbol = step.quickTransaction.currencySymbol;
              return {
                ...step,
                quickTransaction: {
                  ...step.quickTransaction,
                  resolved: true,
                  submittedSummary: `${payload.type === "income" ? "+" : "-"}${symbol}${payload.amount} · ${payload.description}`,
                },
              };
            }),
          };
        }),
      );

      await sendMessage(
        `Log ${payload.type} of ${symbol}${payload.amount} for "${payload.description.trim()}" in category ${payload.category}.`,
      );
    },
    [hasRunningTool, isStreaming, sendMessage],
  );

  return {
    messages,
    conversations,
    activeConversationId,
    isStreaming,
    hasRunningTool,
    isLoadingHistory,
    isLoadingMessages,
    error,
    sendMessage,
    stopStreaming,
    retryLastMessage,
    resetChat,
    refreshConversations,
    selectConversation,
    removeConversation,
    respondToConfirmation,
    respondToSelection,
    respondToAmountInput,
    respondToQuickTransaction,
  };
}

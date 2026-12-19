import { useCallback, useEffect, useRef, useState } from "react";
import { type ChatMessageItem, streamNemoChat, type ToolExecutionStep } from "../api/ai-chat";
import {
  type ConversationItem,
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
} from "../api/conversations";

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
  return undefined;
}

function extractOutputDetails(output: unknown): {
  resultCount?: number;
  sources?: Array<{ title?: string; url: string }>;
} {
  if (!output || typeof output !== "object") return {};
  const record = output as Record<string, unknown>;
  if (!Array.isArray(record.results)) return {};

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
  };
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

export function useNemoChat(isAuthenticated: boolean) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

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

  const sendMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || isStreaming) return;

      const userMessage: ChatMessageItem = {
        id: `u-${Date.now()}`,
        role: "user",
        text: content,
      };
      const assistantId = `a-${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessageItem = {
        id: assistantId,
        role: "assistant",
        text: "",
      };

      const nextHistory = [...messages, userMessage];
      setMessages([...nextHistory, assistantPlaceholder]);
      setError(null);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let targetConversationId = activeConversationId;
        if (!targetConversationId && isAuthenticated) {
          const created = await createConversation();
          targetConversationId = created.id;
          setActiveConversationId(created.id);
        }

        let currentStep = 0;

        await streamNemoChat({
          messages: nextHistory,
          conversationId: targetConversationId,
          signal: controller.signal,
          onStepStart: () => {
            currentStep += 1;
          },
          onToolStart: ({ toolCallId, toolName }) => {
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
            const details = extractOutputDetails(output);
            setMessages((prev) =>
              prev.map((msg) => {
                if (msg.id !== assistantId) return msg;
                return {
                  ...msg,
                  toolSteps: (msg.toolSteps ?? []).map((step) =>
                    step.toolCallId === toolCallId
                      ? {
                          ...step,
                          status: "completed",
                          ...details,
                        }
                      : step,
                  ),
                };
              }),
            );
          },
          onToolError: ({ toolCallId, errorText }) => {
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
        if (!isAbort) {
          setError(err instanceof Error ? err.message : "Failed to get response from Nemo.");
          setMessages((prev) =>
            prev.filter(
              (msg) => !(msg.id === assistantId && msg.text.length === 0 && !msg.toolSteps?.length),
            ),
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [activeConversationId, isAuthenticated, isStreaming, messages, refreshConversations],
  );

  return {
    messages,
    conversations,
    activeConversationId,
    isStreaming,
    isLoadingHistory,
    isLoadingMessages,
    error,
    sendMessage,
    stopStreaming,
    resetChat,
    refreshConversations,
    selectConversation,
    removeConversation,
  };
}

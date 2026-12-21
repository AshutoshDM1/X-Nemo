import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Spinner, useToast } from "heroui-native";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Mascot, type MascotState, useMascotStore } from "@/components/mascot";
import { TourCard, TourCongratsModal } from "@/components/navigation/tour-coachmark";
import { useAuth } from "@/modules/auth";
import { useAppTourStore } from "@/modules/onboarding/store/app-tour.store";
import type { ToolExecutionStep } from "../api/ai-chat";
import {
  ChatComposer,
  DashboardHeader,
  HistorySheet,
  MarkdownText,
  NemoOrb,
  PromptChips,
  ToolExecutionCard,
} from "../components";
import { useNemoChat } from "../hooks/use-nemo-chat";
import { useVoiceRecorder } from "../hooks/use-voice-recorder";

function SmoothStreamingText({ text, isStreaming }: { text: string; isStreaming: boolean }) {
  const [visibleCount, setVisibleCount] = useState(() => (isStreaming ? 0 : text.length));

  useEffect(() => {
    if (!isStreaming) {
      setVisibleCount(text.length);
      return;
    }
    if (visibleCount >= text.length) return;

    const timer = setTimeout(() => {
      setVisibleCount((prev) => {
        const remaining = text.length - prev;
        if (remaining <= 0) return text.length;
        const step = Math.max(1, Math.ceil(remaining / 4));
        return Math.min(text.length, prev + step);
      });
    }, 18);

    return () => clearTimeout(timer);
  }, [isStreaming, text.length, visibleCount]);

  const shownText = isStreaming ? text.slice(0, visibleCount) : text;
  return <MarkdownText text={shownText} />;
}

function getPostToolMascotHint(
  steps: ToolExecutionStep[],
): { state: MascotState; text: string } | null {
  if (steps.some((s) => s.status === "awaiting_confirmation" && !s.confirmation?.resolved)) {
    return { state: "surprised", text: "Tap Confirm or Cancel below!" };
  }
  if (steps.some((s) => s.status === "awaiting_selection" && !s.selection?.resolved)) {
    return { state: "curious", text: "Pick your choices below!" };
  }
  if (steps.some((s) => s.status === "awaiting_amount_input" && !s.amountInput?.resolved)) {
    return { state: "thinking", text: "Choose a preset or enter an amount!" };
  }
  if (
    steps.some((s) => s.status === "awaiting_quick_transaction" && !s.quickTransaction?.resolved)
  ) {
    return { state: "speaking", text: "Fill in the details and tap Save!" };
  }
  if (steps.some((s) => Boolean(s.visualCard))) {
    return { state: "excited", text: "Here's your visual breakdown!" };
  }
  return null;
}

export function DashboardScreen() {
  const router = useRouter();
  const { prompt: initialPrompt } = useLocalSearchParams<{ prompt?: string }>();
  const { user } = useAuth();
  const {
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
  } = useNemoChat(Boolean(user));

  const [draftInput, setDraftInput] = useState<string | null>(null);
  const input =
    draftInput !== null
      ? draftInput
      : typeof initialPrompt === "string"
        ? initialPrompt.trim()
        : "";
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showAllPrompts, setShowAllPrompts] = useState(false);
  const { toast } = useToast();
  const lastShownErrorRef = useRef<string | null>(null);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const setGlobalMascotState = useMascotStore((s) => s.setState);
  const tourStep = useAppTourStore((s) => s.step);
  const setTourStep = useAppTourStore((s) => s.setStep);
  const completeTour = useAppTourStore((s) => s.completeTour);

  useEffect(() => {
    if (tourStep === "nav_nemo_ai") {
      setTourStep("ai_chat_overview");
    }
  }, [setTourStep, tourStep]);
  const {
    isRecording,
    isTranscribing,
    durationSec,
    audioLevel,
    voiceError,
    clearVoiceError,
    startRecording,
    cancelRecording,
    stopAndTranscribe,
  } = useVoiceRecorder();

  const mascotState: MascotState = useMemo(() => {
    if (isRecording) return "listening";
    if (isTranscribing) return "thinking";
    if (!isStreaming) return "idle";

    const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (latestAssistant?.toolSteps?.some((step) => step.status === "running")) {
      return "working";
    }
    if (latestAssistant?.text.trim()) {
      return "speaking";
    }
    return "thinking";
  }, [isRecording, isStreaming, isTranscribing, messages]);

  useEffect(() => {
    setGlobalMascotState(mascotState);
  }, [mascotState, setGlobalMascotState]);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const isBusy = isStreaming || hasRunningTool;

  useEffect(() => {
    const rawError = voiceError ?? error;
    if (!rawError) {
      lastShownErrorRef.current = null;
      return;
    }
    if (lastShownErrorRef.current === rawError) return;
    lastShownErrorRef.current = rawError;

    const friendlyDescription = /rate limit|429|GatewayRateLimitError/i.test(rawError)
      ? "Too many requests right now. Please wait a few seconds and try again."
      : rawError;

    toast.show({
      variant: "danger",
      label: voiceError ? "Voice Error" : "Nemo Error",
      description: friendlyDescription,
      placement: "top",
    });
  }, [error, toast, voiceError]);

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || isBusy) return;

    if (!textToSend) {
      setDraftInput("");
    }
    setStatusNotice(null);
    void sendMessage(content);
  };

  const handleNewChat = () => {
    resetChat();
    setDraftInput("");
    setStatusNotice(null);
    clearVoiceError();
  };

  const handleStartVoice = async () => {
    setStatusNotice(null);
    clearVoiceError();
    await startRecording();
  };

  const handleConfirmVoice = async () => {
    const transcribed = await stopAndTranscribe();
    if (!transcribed) return;

    setDraftInput((prev) => {
      const current = (prev ?? input).trim();
      return current ? `${current} ${transcribed}` : transcribed;
    });
  };

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/dashboard");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <DashboardHeader
          onClosePress={handleClose}
          onHistoryPress={() => {
            void refreshConversations();
            setHistoryOpen(true);
          }}
          onNewChatPress={handleNewChat}
        />

        {statusNotice ? (
          <Text className="font-sans px-5 pb-1 text-center text-[12px] text-[#6B7280]">
            {statusNotice}
          </Text>
        ) : null}

        {isLoadingMessages ? (
          <View className="flex-1 items-center justify-center">
            <Spinner size="lg" color="#0047FF" />
          </View>
        ) : messages.length === 0 ? (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: showAllPrompts ? "flex-start" : "center",
              alignItems: "center",
              gap: 18,
              paddingHorizontal: 16,
              paddingTop: showAllPrompts ? 12 : 0,
              paddingBottom: 24,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {!showAllPrompts ? (
              <>
                <NemoOrb state={mascotState} />

                <Text className="font-sans text-center text-[26px] font-bold leading-[32px] tracking-tight text-[#111827]">
                  {firstName
                    ? `How can I assist\nyou today, ${firstName}?`
                    : "How can I assist\nyou today?"}
                </Text>
              </>
            ) : null}

            <PromptChips
              expanded={showAllPrompts}
              onToggleExpand={() => setShowAllPrompts((prev) => !prev)}
              onSelect={(prompt) => handleSend(prompt)}
            />
          </ScrollView>
        ) : (
          <ScrollView
            ref={scrollViewRef}
            className="flex-1 px-4"
            contentContainerStyle={{ gap: 12, paddingVertical: 16 }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastMessage = idx === messages.length - 1;
              const hasTools = Boolean(msg.toolSteps && msg.toolSteps.length > 0);
              const isRunningTools = Boolean(msg.toolSteps?.some((s) => s.status === "running"));
              const displayText =
                msg.text || (isStreaming && !isUser && !isRunningTools ? "Thinking..." : "");

              if (isUser) {
                return (
                  <View key={msg.id} className="max-w-[85%] self-end items-end gap-1.5">
                    <View className="rounded-3xl bg-[#111827] px-4 py-3">
                      {displayText ? (
                        <Text className="font-sans text-[14px] leading-5 text-white">
                          {displayText}
                        </Text>
                      ) : null}
                    </View>
                    {isLastMessage && !isBusy ? (
                      <Pressable
                        onPress={() => void retryLastMessage()}
                        accessibilityRole="button"
                        accessibilityLabel="Retry message"
                        className="flex-row items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1.5 active:opacity-75"
                      >
                        <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
                          <Path
                            d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"
                            stroke="#111827"
                            strokeWidth={2.2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                        <Text className="font-sans text-[12px] font-semibold text-[#111827]">
                          Retry
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              }

              const isThinkingBubble = isLastMessage && isStreaming && !msg.text && !isRunningTools;
              const postToolHint =
                isLastMessage && !isStreaming && msg.toolSteps
                  ? getPostToolMascotHint(msg.toolSteps)
                  : null;

              return (
                <View key={msg.id} className="max-w-[85%] self-start gap-2">
                  {hasTools && msg.toolSteps ? (
                    <ToolExecutionCard steps={msg.toolSteps} section="tools" />
                  ) : null}

                  {isLastMessage && isStreaming && isRunningTools && !msg.text ? (
                    <View className="flex-row items-center gap-2.5">
                      <Mascot size={36} state="working" interactive={false} />
                      <View className="rounded-2xl border border-[#E5E7EB] bg-white px-3.5 py-2">
                        <Text className="font-sans text-[13px] font-medium text-[#4B5563]">
                          Checking your data...
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {isThinkingBubble ? (
                    <View className="flex-row items-center gap-2.5">
                      <Mascot size={36} state="thinking" interactive={false} />
                      <View className="rounded-2xl bg-[#F5F5F7] px-4 py-2.5">
                        <Text className="font-sans text-[13.5px] font-medium text-[#4B5563]">
                          Thinking...
                        </Text>
                      </View>
                    </View>
                  ) : displayText ? (
                    <View className="rounded-3xl bg-[#F5F5F7] px-4 py-3">
                      <SmoothStreamingText
                        text={displayText}
                        isStreaming={isLastMessage && isStreaming}
                      />
                    </View>
                  ) : null}

                  {!(isLastMessage && isStreaming) && hasTools && msg.toolSteps ? (
                    <Animated.View entering={FadeInDown.duration(220)}>
                      <ToolExecutionCard
                        steps={msg.toolSteps}
                        section="interactive"
                        isDisabled={isBusy}
                        onConfirmAction={(toolCallId, approved) =>
                          void respondToConfirmation(msg.id, toolCallId, approved)
                        }
                        onSelectOptions={(toolCallId, selectedLabels) =>
                          void respondToSelection(msg.id, toolCallId, selectedLabels)
                        }
                        onSubmitAmount={(toolCallId, amount) =>
                          void respondToAmountInput(msg.id, toolCallId, amount)
                        }
                        onSubmitQuickTransaction={(toolCallId, payload) =>
                          void respondToQuickTransaction(msg.id, toolCallId, payload)
                        }
                      />
                    </Animated.View>
                  ) : null}

                  {postToolHint ? (
                    <Animated.View
                      entering={FadeInDown.duration(240)}
                      className="mt-0.5 flex-row items-center gap-2"
                    >
                      <Mascot size={32} state={postToolHint.state} interactive={false} />
                      <View className="rounded-2xl border border-[#E5E7EB] bg-white px-3 py-1.5">
                        <Text className="font-sans text-[12px] font-semibold text-[#111827]">
                          {postToolHint.text}
                        </Text>
                      </View>
                    </Animated.View>
                  ) : null}

                  {isLastMessage && !isBusy && msg.quickReplies && msg.quickReplies.length > 0 ? (
                    <Animated.View
                      entering={FadeInDown.duration(220)}
                      className="mt-0.5 flex-row flex-wrap gap-2"
                    >
                      {msg.quickReplies.map((reply) => (
                        <Pressable
                          key={reply}
                          onPress={() => handleSend(reply)}
                          accessibilityRole="button"
                          accessibilityLabel={reply}
                          className="rounded-full bg-[#111827] px-3.5 py-2 active:opacity-80"
                        >
                          <Text className="font-sans text-[12.5px] font-semibold text-white">
                            {reply}
                          </Text>
                        </Pressable>
                      ))}
                    </Animated.View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        )}

        {tourStep === "ai_chat_overview" ? (
          <View className="px-4 pb-1">
            <TourCard
              stepLabel="7 of 8"
              title="Meet Nemo AI Chat"
              description="Ask about your spending, log expenses in plain English, set budgets, or tap any quick prompt above."
              primaryLabel="Next"
              onPrimaryPress={() => setTourStep("ai_voice_button")}
              onSkipPress={() => void completeTour()}
            />
          </View>
        ) : null}

        <ChatComposer
          value={input}
          onChangeText={setDraftInput}
          onSend={() => handleSend()}
          onStop={stopStreaming}
          isStreaming={isBusy}
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          recordingSeconds={durationSec}
          audioLevel={audioLevel}
          highlightVoiceButton={tourStep === "ai_voice_button"}
          onAttachPress={() =>
            setStatusNotice("Bank statement & receipt upload will connect here.")
          }
          onMicPress={() => void handleStartVoice()}
          onVoiceModePress={() => {
            setStatusNotice(null);
            clearVoiceError();
            if (tourStep === "ai_voice_button") {
              setTourStep("congrats");
              return;
            }
            if (activeConversationId) {
              router.push({
                pathname: "/voice" as Href,
                params: { conversationId: activeConversationId },
              } as Href);
            } else {
              router.push("/voice" as Href);
            }
          }}
          onCancelRecording={() => void cancelRecording()}
          onConfirmRecording={() => void handleConfirmVoice()}
        />

        <TourCongratsModal
          visible={tourStep === "congrats"}
          onStartVoiceChat={() => {
            void completeTour();
            router.push("/voice" as Href);
          }}
          onExploreChat={() => {
            void completeTour();
          }}
        />

        <HistorySheet
          visible={historyOpen}
          isAuthenticated={Boolean(user)}
          isLoading={isLoadingHistory}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onClose={() => setHistoryOpen(false)}
          onNewChat={handleNewChat}
          onSelectConversation={(id) => void selectConversation(id)}
          onDeleteConversation={(id) => void removeConversation(id)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Button, Spinner, Surface, useToast } from "heroui-native";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mic, MicOff, Xmark } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { useAuth } from "@/modules/auth";
import { useHandsFreeVoice } from "@/modules/onboarding/hooks/use-hands-free-voice";
import { MarkdownText } from "../components/markdown-text";
import { ToolExecutionCard } from "../components/tool-execution-card";
import { useNemoChat } from "../hooks/use-nemo-chat";

const WAVE_WEIGHTS = [0.45, 0.85, 1.0, 0.75, 0.5] as const;

function VoiceWaveBar({
  audioLevel,
  weight,
  active,
}: {
  audioLevel: number;
  weight: number;
  active: boolean;
}) {
  const height = useSharedValue(4);

  useEffect(() => {
    const target = active ? Math.max(4, Math.round(4 + audioLevel * 14 * weight)) : 4;
    height.value = withTiming(target, { duration: 100 });
  }, [active, audioLevel, height, weight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={`w-[2.5px] rounded-full ${active ? "bg-[#111827]" : "bg-[#9CA3AF]"}`}
    />
  );
}

function VoiceWaveBars({ audioLevel, active }: { audioLevel: number; active: boolean }) {
  return (
    <View className="h-4 flex-row items-center gap-[2.5px]">
      {WAVE_WEIGHTS.map((weight) => (
        <VoiceWaveBar
          key={`wave-${weight}`}
          audioLevel={audioLevel}
          weight={weight}
          active={active}
        />
      ))}
    </View>
  );
}

export function VoiceChatScreen() {
  const router = useRouter();
  const { conversationId } = useLocalSearchParams<{ conversationId?: string }>();
  const { user } = useAuth();
  const {
    messages,
    isStreaming,
    hasRunningTool,
    error,
    sendMessage,
    stopStreaming,
    retryLastMessage,
    selectConversation,
    respondToConfirmation,
    respondToSelection,
    respondToAmountInput,
    respondToQuickTransaction,
  } = useNemoChat(Boolean(user));
  const { toast } = useToast();
  const lastShownErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof conversationId === "string" && conversationId.trim()) {
      void selectConversation(conversationId.trim());
    }
  }, [conversationId, selectConversation]);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      if (!transcript.trim() || isStreaming || hasRunningTool) return;
      await sendMessage(transcript);
    },
    [hasRunningTool, isStreaming, sendMessage],
  );

  const isBusy = isStreaming || hasRunningTool;
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const canRetryAi = Boolean(!isBusy && lastMessage && lastMessage.role === "user");

  const {
    status,
    isPaused,
    audioLevel,
    voiceError,
    togglePause,
    retryListening,
    submitCurrentChunk,
  } = useHandsFreeVoice({
    enabled: !isBusy,
    onTranscript: handleTranscript,
  });

  const latestUserMessage = useMemo(
    () => [...messages].reverse().find((m) => m.role === "user") ?? null,
    [messages],
  );
  const latestAssistantMessage = useMemo(
    () => [...messages].reverse().find((m) => m.role === "assistant") ?? null,
    [messages],
  );

  const isRunningTools = Boolean(
    latestAssistantMessage?.toolSteps?.some((step) => step.status === "running"),
  );

  const mascotState: MascotState = useMemo(() => {
    if (error || status === "error") return "error";
    if (isBusy) {
      if (isRunningTools) return "working";
      if (latestAssistantMessage?.text.trim()) return "speaking";
      return "thinking";
    }
    if (isPaused) return "sleeping";
    if (status === "processing") return "thinking";
    if (status === "speech_detected" || status === "listening") return "listening";
    return "idle";
  }, [error, isBusy, isPaused, isRunningTools, latestAssistantMessage?.text, status]);

  const statusLabel = useMemo(() => {
    if (isBusy) {
      return isRunningTools ? "Nemo is working..." : "Nemo is replying...";
    }
    if (isPaused) return "Paused · Tap to resume";
    if (status === "error") return "Mic error · Tap to retry";
    if (status === "processing") return "Transcribing...";
    if (status === "speech_detected" || status === "listening") return "Listening";
    return "Ready";
  }, [isBusy, isPaused, isRunningTools, status]);

  const assistantText =
    latestAssistantMessage?.text.trim() ||
    (isBusy && !isRunningTools
      ? "Thinking..."
      : !latestUserMessage
        ? "Hi! Speak your question and tap Send whenever you're ready."
        : "");

  const hasTools = Boolean(
    latestAssistantMessage?.toolSteps && latestAssistantMessage.toolSteps.length > 0,
  );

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

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/ai" as Href);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      {/* Minimal Top Bar */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-3">
        <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
          Nemo Voice
        </Text>

        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={handleClose}
          accessibilityLabel="Close voice mode"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <Xmark size={18} color="#111827" />
        </Button>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          gap: 18,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Centered Mascot & Controls */}
        <View className="items-center justify-center">
          <Mascot size={210} state={mascotState} audioLevel={audioLevel} interactive={false} />

          <View className="mt-4 flex-row items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onPress={status === "error" ? retryListening : togglePause}
              isDisabled={status === "processing" || isBusy}
              className={`h-11 rounded-full px-4 ${
                isPaused ? "bg-[#F3F4F6]" : "border border-[#E5E7EB] bg-[#F5F5F7]"
              }`}
            >
              {status === "processing" || isBusy ? (
                <Spinner size="sm" color="#111827" />
              ) : isPaused ? (
                <MicOff size={15} color="#6B7280" />
              ) : status === "error" ? (
                <Mic size={15} color="#DC2626" />
              ) : (
                <>
                  <View className="h-3 w-3 rounded-[3px] bg-[#EF4444]" />
                  <VoiceWaveBars
                    audioLevel={audioLevel}
                    active={status === "speech_detected" || audioLevel > 0.08}
                  />
                </>
              )}
              <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                {statusLabel}
              </Button.Label>
            </Button>

            {isBusy ? (
              <Button
                variant="primary"
                size="sm"
                onPress={stopStreaming}
                className="h-11 rounded-full bg-[#111827] px-5"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-white">
                  Stop
                </Button.Label>
              </Button>
            ) : !isPaused && (status === "listening" || status === "speech_detected") ? (
              <Button
                variant="primary"
                size="sm"
                onPress={() => void submitCurrentChunk()}
                className="h-11 rounded-full bg-[#111827] px-5"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-white">
                  Send
                </Button.Label>
              </Button>
            ) : null}
          </View>
        </View>

        {canRetryAi ? (
          <View className="items-center">
            <Button
              variant="primary"
              size="sm"
              onPress={() => void retryLastMessage()}
              className="h-9 rounded-full bg-[#111827] px-5"
            >
              <Button.Label className="font-sans text-[12.5px] font-semibold text-white">
                Retry AI Response
              </Button.Label>
            </Button>
          </View>
        ) : null}

        {/* Current Turn Response Card (HeroUI Surface, no scrollback) */}
        <Surface
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="gap-3 rounded-3xl bg-[#F5F5F7] p-5 shadow-none"
        >
          {latestUserMessage?.text ? (
            <Text className="font-sans text-[12.5px] italic text-[#6B7280]">
              You said: &ldquo;{latestUserMessage.text}&rdquo;
            </Text>
          ) : null}

          {hasTools && latestAssistantMessage?.toolSteps ? (
            <ToolExecutionCard steps={latestAssistantMessage.toolSteps} section="tools" />
          ) : null}

          {assistantText ? <MarkdownText text={assistantText} /> : null}

          {!isBusy && hasTools && latestAssistantMessage?.toolSteps && latestAssistantMessage ? (
            <ToolExecutionCard
              steps={latestAssistantMessage.toolSteps}
              section="interactive"
              isDisabled={isBusy}
              onConfirmAction={(toolCallId, approved) =>
                void respondToConfirmation(latestAssistantMessage.id, toolCallId, approved)
              }
              onSelectOptions={(toolCallId, selectedLabels) =>
                void respondToSelection(latestAssistantMessage.id, toolCallId, selectedLabels)
              }
              onSubmitAmount={(toolCallId, amount) =>
                void respondToAmountInput(latestAssistantMessage.id, toolCallId, amount)
              }
              onSubmitQuickTransaction={(toolCallId, payload) =>
                void respondToQuickTransaction(latestAssistantMessage.id, toolCallId, payload)
              }
            />
          ) : null}

          {!isBusy &&
          latestAssistantMessage?.quickReplies &&
          latestAssistantMessage.quickReplies.length > 0 ? (
            <View className="mt-1 flex-row flex-wrap gap-2">
              {latestAssistantMessage.quickReplies.map((reply) => (
                <Pressable
                  key={reply}
                  onPress={() => void sendMessage(reply)}
                  className="rounded-full bg-[#111827] px-3.5 py-2 active:opacity-80"
                >
                  <Text className="font-sans text-[12.5px] font-semibold text-white">{reply}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </Surface>
      </ScrollView>
    </SafeAreaView>
  );
}

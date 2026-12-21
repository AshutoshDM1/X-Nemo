import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Button, Spinner, Surface, useToast } from "heroui-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mic, MicOff, VolumeHigh, VolumeSlash, Xmark } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { useAuth } from "@/modules/auth";
import { useHandsFreeVoice } from "@/modules/onboarding/hooks/use-hands-free-voice";
import { sliceWordsByProgress, synthesizeSpeech } from "../api/ai-chat";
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

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[*_~#>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
  } = useNemoChat(Boolean(user), { mode: "voice" });
  const { toast } = useToast();
  const lastShownErrorRef = useRef<string | null>(null);
  const lastSpokenMessageIdRef = useRef<string | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);
  const statusSubRef = useRef<{ remove: () => void } | null>(null);
  const speakRequestIdRef = useRef(0);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSpeakingRef = useRef(false);
  const [isTtsEnabled, setIsTtsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMicCoolingDown, setIsMicCoolingDown] = useState(false);
  const [spokenProgress, setSpokenProgress] = useState(1);
  const revealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearRevealTimer = useCallback(() => {
    if (revealTimerRef.current) {
      clearInterval(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  const finishSpeakingWithCooldown = useCallback(() => {
    clearRevealTimer();
    setSpokenProgress(1);
    setIsSpeaking(false);
    isSpeakingRef.current = false;
    setIsMicCoolingDown(true);
    if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = setTimeout(() => {
      setIsMicCoolingDown(false);
    }, 350);
  }, [clearRevealTimer]);

  const releasePlayer = useCallback(() => {
    statusSubRef.current?.remove();
    statusSubRef.current = null;
    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.remove();
      } catch {
        // Ignore teardown errors
      }
      playerRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    releasePlayer();
    finishSpeakingWithCooldown();
  }, [finishSpeakingWithCooldown, releasePlayer]);

  useEffect(() => {
    return () => {
      speakRequestIdRef.current += 1;
      clearRevealTimer();
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
      releasePlayer();
    };
  }, [clearRevealTimer, releasePlayer]);

  useEffect(() => {
    if (typeof conversationId === "string" && conversationId.trim()) {
      void selectConversation(conversationId.trim());
    }
  }, [conversationId, selectConversation]);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      if (isSpeakingRef.current || !transcript.trim() || isStreaming || hasRunningTool) return;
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
    enabled: !isBusy && !isSpeaking && !isMicCoolingDown,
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

  // Speak each completed assistant reply using OpenAI neural TTS via /api/v1/ai/speak
  useEffect(() => {
    if (!isTtsEnabled || isBusy || !latestAssistantMessage) return;
    const rawText = latestAssistantMessage.text.trim();
    if (!rawText) return;
    if (lastSpokenMessageIdRef.current === latestAssistantMessage.id) return;

    const spoken = stripMarkdownForSpeech(rawText);
    if (!spoken) return;

    lastSpokenMessageIdRef.current = latestAssistantMessage.id;
    const requestId = ++speakRequestIdRef.current;
    releasePlayer();
    clearRevealTimer();
    isSpeakingRef.current = true;
    setIsSpeaking(true);
    setSpokenProgress(0);

    void (async () => {
      try {
        // Cap spoken text strictly to Nemo's concise reply (never tools/cards/markdown)
        const capped = spoken.slice(0, 450);
        const { audioBase64, mediaType } = await synthesizeSpeech(capped);
        if (requestId !== speakRequestIdRef.current) return;

        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });

        const player = createAudioPlayer({
          uri: `data:${mediaType};base64,${audioBase64}`,
        });
        playerRef.current = player;

        const startedAt = Date.now();
        const estimatedDurationMs = Math.max(1200, (capped.length / 14.5) * 1000);
        let sawNativeDuration = false;

        revealTimerRef.current = setInterval(() => {
          if (requestId !== speakRequestIdRef.current) {
            clearRevealTimer();
            return;
          }
          if (sawNativeDuration) return;
          const elapsed = Date.now() - startedAt;
          setSpokenProgress(Math.min(0.96, elapsed / estimatedDurationMs));
        }, 120);

        statusSubRef.current = player.addListener("playbackStatusUpdate", (playbackStatus) => {
          if (requestId !== speakRequestIdRef.current) return;
          if (playbackStatus.duration && playbackStatus.duration > 0) {
            sawNativeDuration = true;
            const ratio = Math.min(
              1,
              Math.max(0, playbackStatus.currentTime / playbackStatus.duration),
            );
            setSpokenProgress(ratio);
          }
          if (playbackStatus.didJustFinish) {
            releasePlayer();
            finishSpeakingWithCooldown();
          }
        });

        player.play();
      } catch (err) {
        if (requestId !== speakRequestIdRef.current) return;
        console.warn("Neural TTS playback failed:", err);
        releasePlayer();
        finishSpeakingWithCooldown();
      }
    })();
  }, [
    clearRevealTimer,
    finishSpeakingWithCooldown,
    isBusy,
    isTtsEnabled,
    latestAssistantMessage,
    releasePlayer,
  ]);

  const isRunningTools = Boolean(
    latestAssistantMessage?.toolSteps?.some((step) => step.status === "running"),
  );

  const mascotState: MascotState = useMemo(() => {
    if (error || status === "error") return "error";
    if (isSpeaking) return "speaking";
    if (isBusy) {
      if (isRunningTools) return "working";
      if (latestAssistantMessage?.text.trim()) return "speaking";
      return "thinking";
    }
    if (isPaused) return "sleeping";
    if (status === "processing") return "thinking";
    if (status === "speech_detected" || status === "listening") return "listening";
    return "idle";
  }, [error, isBusy, isPaused, isRunningTools, isSpeaking, latestAssistantMessage?.text, status]);

  const statusLabel = useMemo(() => {
    if (isSpeaking) return "Nemo is speaking...";
    if (isBusy) {
      return isRunningTools ? "Nemo is working..." : "Nemo is replying...";
    }
    if (isPaused) return "Paused · Tap to resume";
    if (status === "error") return "Mic error · Tap to retry";
    if (status === "processing") return "Transcribing...";
    if (status === "speech_detected" || status === "listening") return "Listening";
    return "Ready";
  }, [isBusy, isPaused, isRunningTools, isSpeaking, status]);

  const hasMessageText = Boolean(latestAssistantMessage?.text.trim());
  const isAwaitingSpeech =
    isTtsEnabled && hasMessageText && lastSpokenMessageIdRef.current !== latestAssistantMessage?.id;
  const isSyncingCaption =
    isTtsEnabled && (isSpeaking || isAwaitingSpeech || (isBusy && hasMessageText));

  const rawAssistantText =
    latestAssistantMessage?.text.trim() ||
    (isBusy && !isRunningTools
      ? "Thinking..."
      : !latestUserMessage
        ? "Hi! Speak your question and tap Send whenever you're ready."
        : "");

  const assistantText = isSyncingCaption
    ? isBusy || isAwaitingSpeech
      ? "Thinking..."
      : sliceWordsByProgress(rawAssistantText, spokenProgress) || "..."
    : rawAssistantText;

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
    stopSpeaking();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/ai" as Href);
  };

  const handleToggleTts = () => {
    if (isTtsEnabled) {
      stopSpeaking();
    }
    setIsTtsEnabled((prev) => !prev);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      {/* Minimal Top Bar */}
      <View className="flex-row items-center justify-between px-5 pt-2 pb-3">
        <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
          Nemo Voice
        </Text>

        <View className="flex-row items-center gap-2">
          <Button
            isIconOnly
            variant="secondary"
            size="sm"
            onPress={handleToggleTts}
            accessibilityLabel={isTtsEnabled ? "Mute Nemo voice" : "Unmute Nemo voice"}
            className="h-10 w-10 rounded-full bg-[#F3F4F6]"
          >
            {isTtsEnabled ? (
              <VolumeHigh size={18} color="#111827" />
            ) : (
              <VolumeSlash size={18} color="#6B7280" />
            )}
          </Button>

          <Button
            isIconOnly
            variant="primary"
            size="sm"
            onPress={handleClose}
            accessibilityLabel="Close voice mode"
            className="h-10 w-10 rounded-full bg-[#111827]"
          >
            <Xmark size={18} color="#FFFFFF" />
          </Button>
        </View>
      </View>

      {/* Fixed Mascot & Controls Stage — zero layout shift */}
      <View className="items-center justify-center px-5 pt-2 pb-4">
        <Mascot size={184} state={mascotState} audioLevel={audioLevel} interactive={false} />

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
            {isSpeaking ? null : status === "processing" || isBusy ? (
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

          {isSpeaking ? (
            <Button
              variant="primary"
              size="sm"
              onPress={stopSpeaking}
              className="h-11 rounded-full bg-[#111827] px-5"
            >
              <Button.Label className="font-sans text-[13px] font-semibold text-white">
                Stop
              </Button.Label>
            </Button>
          ) : isBusy ? (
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

        {canRetryAi ? (
          <View className="mt-3 items-center">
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
      </View>

      {/* Inline Scrollable Response & Tools Section */}
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ paddingBottom: 28, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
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

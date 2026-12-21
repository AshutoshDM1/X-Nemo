import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Spinner } from "heroui-native";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type MascotState, useMascotStore } from "@/components/mascot";
import { useAuth } from "@/modules/auth";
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
    resetChat,
    refreshConversations,
    selectConversation,
    removeConversation,
    respondToConfirmation,
    respondToSelection,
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
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const setGlobalMascotState = useMascotStore((s) => s.setState);
  const {
    isRecording,
    isTranscribing,
    durationSec,
    voiceError,
    clearVoiceError,
    startRecording,
    cancelRecording,
    stopAndTranscribe,
  } = useVoiceRecorder();

  const mascotState: MascotState = useMemo(() => {
    if (error || voiceError) return "error";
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
  }, [error, isRecording, isStreaming, isTranscribing, messages, voiceError]);

  useEffect(() => {
    setGlobalMascotState(mascotState);
  }, [mascotState, setGlobalMascotState]);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const isBusy = isStreaming || hasRunningTool;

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

        {error || voiceError ? (
          <Text className="font-sans px-5 pb-1 text-center text-[12px] text-[#DC2626]">
            {voiceError ?? error}
          </Text>
        ) : null}

        {isLoadingMessages ? (
          <View className="flex-1 items-center justify-center">
            <Spinner size="lg" color="#0047FF" />
          </View>
        ) : messages.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-5 px-4 pb-6">
            <NemoOrb state={mascotState} />

            <Text className="font-sans text-center text-[26px] font-bold leading-[32px] tracking-tight text-[#111827]">
              {firstName
                ? `How can I assist\nyou today, ${firstName}?`
                : "How can I assist\nyou today?"}
            </Text>

            <PromptChips onSelect={(prompt) => handleSend(prompt)} />
          </View>
        ) : (
          <ScrollView
            ref={scrollViewRef}
            className="flex-1 px-4"
            contentContainerStyle={{ gap: 12, paddingVertical: 16 }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const hasTools = Boolean(msg.toolSteps && msg.toolSteps.length > 0);
              const isRunningTools = Boolean(msg.toolSteps?.some((s) => s.status === "running"));
              const displayText =
                msg.text || (isStreaming && !isUser && !isRunningTools ? "Thinking..." : "");

              if (isUser) {
                return (
                  <View
                    key={msg.id}
                    className="max-w-[85%] self-end rounded-3xl bg-[#111827] px-4 py-3"
                  >
                    {displayText ? (
                      <Text className="font-sans text-[14px] leading-5 text-white">
                        {displayText}
                      </Text>
                    ) : null}
                  </View>
                );
              }

              return (
                <View key={msg.id} className="max-w-[85%] self-start gap-2">
                  {hasTools && msg.toolSteps ? (
                    <ToolExecutionCard steps={msg.toolSteps} section="tools" />
                  ) : null}

                  {displayText ? (
                    <View className="rounded-3xl bg-[#F5F5F7] px-4 py-3">
                      <MarkdownText text={displayText} />
                    </View>
                  ) : null}

                  {hasTools && msg.toolSteps ? (
                    <ToolExecutionCard
                      steps={msg.toolSteps}
                      section="interactive"
                      onConfirmAction={(toolCallId, approved) =>
                        void respondToConfirmation(msg.id, toolCallId, approved)
                      }
                      onSelectOptions={(toolCallId, selectedLabels) =>
                        void respondToSelection(msg.id, toolCallId, selectedLabels)
                      }
                    />
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        )}

        <ChatComposer
          value={input}
          onChangeText={setDraftInput}
          onSend={() => handleSend()}
          onStop={stopStreaming}
          isStreaming={isBusy}
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          recordingSeconds={durationSec}
          onAttachPress={() =>
            setStatusNotice("Bank statement & receipt upload will connect here.")
          }
          onMicPress={() => void handleStartVoice()}
          onVoiceModePress={() => {
            setStatusNotice(null);
            clearVoiceError();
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

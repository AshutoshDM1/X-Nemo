import { useLocalSearchParams, useRouter } from "expo-router";
import { Spinner } from "heroui-native";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type MascotState, useMascotStore } from "@/components/mascot";
import { useAuth } from "@/modules/auth";
import {
  ChatComposer,
  DashboardHeader,
  HistoryDrawer,
  NemoOrb,
  PromptChips,
  ToolExecutionCard,
} from "../components";
import { useNemoChat } from "../hooks/use-nemo-chat";

export function DashboardScreen() {
  const router = useRouter();
  const { prompt: initialPrompt } = useLocalSearchParams<{ prompt?: string }>();
  const { user } = useAuth();
  const {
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

  const mascotState: MascotState = useMemo(() => {
    if (error) return "error";
    if (!isStreaming) return "idle";

    const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (latestAssistant?.toolSteps?.some((step) => step.status === "running")) {
      return "working";
    }
    if (latestAssistant?.text.trim()) {
      return "speaking";
    }
    return "thinking";
  }, [error, isStreaming, messages]);

  useEffect(() => {
    setGlobalMascotState(mascotState);
  }, [mascotState, setGlobalMascotState]);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || isStreaming) return;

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
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 pb-[76px]"
      >
        <DashboardHeader
          userName={user?.name}
          mascotState={mascotState}
          showMiniMascot={messages.length > 0}
          onMenuPress={() => {
            void refreshConversations();
            setHistoryOpen(true);
          }}
          onNewChatPress={handleNewChat}
          onProfilePress={() => router.push("/profile")}
        />

        {statusNotice ? (
          <Text className="font-sans px-5 pb-1 text-center text-[12px] text-[#6B7280]">
            {statusNotice}
          </Text>
        ) : null}

        {error ? (
          <Text className="font-sans px-5 pb-1 text-center text-[12px] text-[#DC2626]">
            {error}
          </Text>
        ) : null}

        {isLoadingMessages ? (
          <View className="flex-1 items-center justify-center">
            <Spinner size="lg" color="#0047FF" />
          </View>
        ) : messages.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-6 px-4 pb-8">
            <NemoOrb state={mascotState} />

            <Text className="font-sans text-center text-[28px] font-bold leading-[34px] tracking-tight text-[#111827]">
              {firstName
                ? `How can I assist\nyou today, ${firstName}!`
                : "How can I assist\nyou today!"}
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

              return (
                <View
                  key={msg.id}
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    isUser ? "self-end bg-[#0047FF]" : "self-start bg-[#F3F4F6]"
                  }`}
                >
                  {!isUser && hasTools && msg.toolSteps ? (
                    <ToolExecutionCard steps={msg.toolSteps} />
                  ) : null}

                  {displayText ? (
                    <Text
                      className={`font-sans text-[14px] leading-5 ${isUser ? "text-white" : "text-[#111827]"}`}
                    >
                      {displayText}
                    </Text>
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
          isStreaming={isStreaming}
          onAttachPress={() =>
            setStatusNotice("Bank statement & receipt upload will connect here.")
          }
          onMicPress={() => setStatusNotice("Voice mode will connect here.")}
        />

        <HistoryDrawer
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

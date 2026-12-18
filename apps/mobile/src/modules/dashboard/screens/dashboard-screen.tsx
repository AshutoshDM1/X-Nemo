import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/modules/auth";
import { ChatComposer, DashboardHeader, NemoOrb, PromptChips } from "../components";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

export function DashboardScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const sendMessage = (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: content,
    };
    const replyMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "assistant",
      text: "Got it — connect me to `/api/v1/ai/chat` to stream live financial insights from Nemo.",
    };

    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput("");
    setStatusNotice(null);
  };

  const resetChat = () => {
    setMessages([]);
    setInput("");
    setStatusNotice(null);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <DashboardHeader
          onMenuPress={() => setStatusNotice(user ? `Signed in as ${user.email}` : "Not signed in")}
          onNewChatPress={resetChat}
          onMorePress={() => {
            void signOut().then(() => router.replace("/welcome"));
          }}
        />

        {statusNotice ? (
          <Text className="px-5 pb-1 text-center text-[12px] text-[#6B7280]">{statusNotice}</Text>
        ) : null}

        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-6 px-4 pb-8">
            <NemoOrb />

            <Text className="text-center text-[28px] font-bold leading-[34px] tracking-tight text-[#111827]">
              {firstName
                ? `How can I assist\nyou today, ${firstName}!`
                : "How can I assist\nyou today!"}
            </Text>

            <PromptChips onSelect={(prompt) => sendMessage(prompt)} />
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-4"
            contentContainerStyle={{ gap: 12, paddingVertical: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <View
                  key={msg.id}
                  className={`max-w-[82%] rounded-2xl px-4 py-3 ${
                    isUser ? "self-end bg-[#0047FF]" : "self-start bg-[#F3F4F6]"
                  }`}
                >
                  <Text
                    className={`text-[14px] leading-5 ${isUser ? "text-white" : "text-[#111827]"}`}
                  >
                    {msg.text}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        )}

        <ChatComposer
          value={input}
          onChangeText={setInput}
          onSend={() => sendMessage()}
          onAttachPress={() =>
            setStatusNotice("Bank statement & receipt upload will connect here.")
          }
          onMicPress={() => setStatusNotice("Voice mode will connect here.")}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

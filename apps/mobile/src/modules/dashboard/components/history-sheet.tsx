import { Button, PressableFeedback, Spinner } from "heroui-native";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { ChatPlus, Trash9, Xmark } from "reicon-react-native";
import type { ConversationItem } from "../api/conversations";

type HistorySheetProps = {
  visible: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  conversations: ConversationItem[];
  activeConversationId: string | null;
  onClose: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
};

const SHEET_HEIGHT = 480;

export function HistorySheet({
  visible,
  isAuthenticated,
  isLoading,
  conversations,
  activeConversationId,
  onClose,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
}: HistorySheetProps) {
  const [rendered, setRendered] = useState(visible);
  const translateY = useSharedValue(SHEET_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.value = withTiming(1, {
        duration: 220,
        easing: Easing.out(Easing.quad),
      });
      translateY.value = withSpring(0, {
        damping: 22,
        stiffness: 220,
        mass: 0.9,
      });
      return;
    }

    if (rendered) {
      backdropOpacity.value = withTiming(0, {
        duration: 180,
        easing: Easing.in(Easing.quad),
      });
      translateY.value = withTiming(
        SHEET_HEIGHT,
        { duration: 200, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        },
      );
    }
  }, [backdropOpacity, rendered, translateY, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!rendered) {
    return null;
  }

  return (
    <Modal visible={rendered} transparent animationType="none" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Animated.View
          style={backdropStyle}
          className="absolute inset-0 bg-black/40"
          pointerEvents="none"
        />

        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Close conversations" />

        <Animated.View
          style={[{ maxHeight: "75%" }, sheetStyle]}
          className="z-10 rounded-t-3xl bg-white px-5 pt-3 pb-8"
        >
          <View className="mb-3 items-center">
            <View className="h-1 w-10 rounded-full bg-[#E5E7EB]" />
          </View>

          <View className="flex-row items-center justify-between pb-3">
            <Text className="font-sans text-[18px] font-bold text-[#111827]">Conversations</Text>
            <Button
              isIconOnly
              variant="secondary"
              size="sm"
              onPress={onClose}
              accessibilityLabel="Close conversations"
              className="h-9 w-9 rounded-full bg-[#F3F4F6]"
            >
              <Xmark size={16} color="#111827" />
            </Button>
          </View>

          <Button
            variant="primary"
            size="md"
            onPress={() => {
              onNewChat();
              onClose();
            }}
            accessibilityLabel="New Chat"
            className="mb-3 h-11 w-full rounded-full bg-[#111827]"
          >
            <ChatPlus size={16} color="#FFFFFF" />
            <Button.Label className="font-sans text-[13px] font-semibold text-white">
              New Chat
            </Button.Label>
          </Button>

          <ScrollView
            className="max-h-[340px]"
            contentContainerStyle={{ gap: 8, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
          >
            {!isAuthenticated ? (
              <Text className="font-sans py-6 text-center text-[13px] text-[#6B7280]">
                Sign in to save and view your conversation history.
              </Text>
            ) : isLoading ? (
              <View className="items-center py-8">
                <Spinner size="md" />
              </View>
            ) : conversations.length === 0 ? (
              <Text className="font-sans py-6 text-center text-[13px] text-[#6B7280]">
                No conversations yet. Start a new chat with Nemo!
              </Text>
            ) : (
              conversations.map((item) => {
                const isActive = item.id === activeConversationId;
                return (
                  <PressableFeedback
                    key={item.id}
                    onPress={() => {
                      onSelectConversation(item.id);
                      onClose();
                    }}
                    className={`overflow-hidden rounded-2xl px-3.5 py-3 ${
                      isActive ? "bg-[#111827]" : "bg-[#F5F5F7]"
                    }`}
                  >
                    <PressableFeedback.Highlight />
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1 pr-2">
                        <Text
                          numberOfLines={1}
                          className={`font-sans text-[14px] font-semibold ${
                            isActive ? "text-white" : "text-[#111827]"
                          }`}
                        >
                          {item.title}
                        </Text>
                        <Text
                          className={`font-sans mt-0.5 text-[11px] ${
                            isActive ? "text-white/70" : "text-[#6B7280]"
                          }`}
                        >
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </Text>
                      </View>

                      <Button
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        onPress={() => onDeleteConversation(item.id)}
                        accessibilityLabel={`Delete ${item.title}`}
                        className="h-8 w-8 rounded-full"
                      >
                        <Trash9 size={15} color={isActive ? "#FFFFFF" : "#6B7280"} />
                      </Button>
                    </View>
                  </PressableFeedback>
                );
              })
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

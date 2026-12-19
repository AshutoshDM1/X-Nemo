import { Button, Separator, Spinner } from "heroui-native";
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
import { SafeAreaView } from "react-native-safe-area-context";
import type { ConversationItem } from "../api/conversations";
import { NewChatIcon, TrashIcon } from "./dashboard-icons";

type HistoryDrawerProps = {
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

const DRAWER_WIDTH = 320;

export function HistoryDrawer({
  visible,
  isAuthenticated,
  isLoading,
  conversations,
  activeConversationId,
  onClose,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
}: HistoryDrawerProps) {
  const [rendered, setRendered] = useState(visible);
  const translateX = useSharedValue(-DRAWER_WIDTH);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.value = withTiming(1, {
        duration: 220,
        easing: Easing.out(Easing.quad),
      });
      translateX.value = withSpring(0, {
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
      translateX.value = withTiming(
        -DRAWER_WIDTH,
        { duration: 200, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        },
      );
    }
  }, [backdropOpacity, rendered, translateX, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  if (!rendered) {
    return null;
  }

  return (
    <Modal visible={rendered} transparent animationType="none" onRequestClose={onClose}>
      <View className="flex-1 flex-row">
        <Animated.View
          style={backdropStyle}
          className="absolute inset-0 bg-black/40"
          pointerEvents="none"
        />

        <Animated.View
          style={[{ maxWidth: DRAWER_WIDTH }, drawerStyle]}
          className="z-10 w-[82%] bg-white"
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
            <View className="flex-row items-center justify-between px-5 py-4">
              <Text className="font-sans text-[18px] font-bold text-[#111827]">Conversations</Text>
              <Button variant="ghost" size="sm" onPress={onClose} accessibilityLabel="Close drawer">
                <Button.Label className="font-sans text-[14px] font-semibold text-[#6B7280]">
                  Close
                </Button.Label>
              </Button>
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="px-4 pt-4 pb-2">
              <Button
                variant="primary"
                size="md"
                onPress={() => {
                  onNewChat();
                  onClose();
                }}
                accessibilityLabel="New Chat"
                className="h-11 w-full rounded-full bg-[#0047FF]"
              >
                <NewChatIcon size={17} color="#FFFFFF" />
                <Button.Label className="font-sans text-[14px] font-semibold text-white">
                  New Chat
                </Button.Label>
              </Button>
            </View>

            <ScrollView className="flex-1 px-3 py-2" contentContainerStyle={{ gap: 6 }}>
              {!isAuthenticated ? (
                <Text className="font-sans px-3 py-6 text-center text-[13px] text-[#6B7280]">
                  Sign in to save and view your conversation history.
                </Text>
              ) : isLoading ? (
                <View className="items-center py-8">
                  <Spinner size="md" color="#0047FF" />
                </View>
              ) : conversations.length === 0 ? (
                <Text className="font-sans px-3 py-6 text-center text-[13px] text-[#6B7280]">
                  No conversations yet. Start a new chat with Nemo!
                </Text>
              ) : (
                conversations.map((item) => {
                  const isActive = item.id === activeConversationId;
                  return (
                    <View
                      key={item.id}
                      className={`flex-row items-center rounded-xl px-3 py-2.5 ${
                        isActive ? "bg-[#EFF6FF]" : "bg-white"
                      }`}
                    >
                      <Pressable
                        onPress={() => {
                          onSelectConversation(item.id);
                          onClose();
                        }}
                        className="flex-1 pr-2"
                      >
                        <Text
                          numberOfLines={1}
                          className={`font-sans text-[14px] font-medium ${
                            isActive ? "text-[#0047FF]" : "text-[#111827]"
                          }`}
                        >
                          {item.title}
                        </Text>
                        <Text className="font-sans mt-0.5 text-[11px] text-[#9CA3AF]">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </Text>
                      </Pressable>

                      <Button
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        onPress={() => onDeleteConversation(item.id)}
                        accessibilityLabel={`Delete ${item.title}`}
                        className="h-8 w-8 rounded-full"
                      >
                        <TrashIcon size={16} color="#9CA3AF" />
                      </Button>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </SafeAreaView>
        </Animated.View>

        <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Close drawer" />
      </View>
    </Modal>
  );
}

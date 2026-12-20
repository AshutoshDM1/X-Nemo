import { Button } from "heroui-native";
import { View } from "react-native";
import { ChatPlus, History, Xmark } from "reicon-react-native";

type DashboardHeaderProps = {
  onClosePress: () => void;
  onHistoryPress: () => void;
  onNewChatPress: () => void;
};

export function DashboardHeader({
  onClosePress,
  onHistoryPress,
  onNewChatPress,
}: DashboardHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 pt-2 pb-3">
      <View className="flex-row items-center gap-2.5">
        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={onClosePress}
          accessibilityLabel="Close AI chat"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <Xmark size={18} color="#111827" />
        </Button>
      </View>

      <View className="flex-row items-center gap-2">
        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={onHistoryPress}
          accessibilityLabel="Conversation history"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <History size={18} color="#111827" />
        </Button>

        <Button
          variant="primary"
          size="sm"
          onPress={onNewChatPress}
          accessibilityLabel="New chat"
          className="h-10 rounded-full bg-[#111827] px-3.5"
        >
          <ChatPlus size={16} color="#FFFFFF" />
          <Button.Label className="font-sans text-[13px] font-semibold text-white">
            New Chat
          </Button.Label>
        </Button>
      </View>
    </View>
  );
}

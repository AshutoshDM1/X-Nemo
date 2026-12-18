import { Pressable, View } from "react-native";
import { MenuIcon, MoreHorizontalIcon, NewChatIcon } from "./dashboard-icons";

type DashboardHeaderProps = {
  onMenuPress: () => void;
  onNewChatPress: () => void;
  onMorePress: () => void;
};

export function DashboardHeader({
  onMenuPress,
  onNewChatPress,
  onMorePress,
}: DashboardHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 pt-2 pb-3">
      <Pressable
        onPress={onMenuPress}
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        className="h-10 w-10 items-center justify-center rounded-full border border-[#F1F5F9] bg-white shadow-xs active:opacity-75"
      >
        <MenuIcon size={18} color="#111827" />
      </Pressable>

      <View className="h-10 flex-row items-center gap-3 rounded-full border border-[#F1F5F9] bg-white px-3.5 shadow-xs">
        <Pressable
          onPress={onNewChatPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="New conversation"
          className="active:opacity-65"
        >
          <NewChatIcon size={18} color="#111827" />
        </Pressable>

        <Pressable
          onPress={onMorePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="More options"
          className="active:opacity-65"
        >
          <MoreHorizontalIcon size={18} color="#111827" />
        </Pressable>
      </View>
    </View>
  );
}

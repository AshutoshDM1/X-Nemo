import { Avatar, Button } from "heroui-native";
import { Pressable, Text, View } from "react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { MenuIcon, NewChatIcon, UserProfileIcon } from "./dashboard-icons";

type DashboardHeaderProps = {
  userName?: string | null;
  mascotState?: MascotState;
  showMiniMascot?: boolean;
  onMenuPress: () => void;
  onNewChatPress: () => void;
  onProfilePress: () => void;
};

export function DashboardHeader({
  userName,
  mascotState = "idle",
  showMiniMascot = false,
  onMenuPress,
  onNewChatPress,
  onProfilePress,
}: DashboardHeaderProps) {
  const initial = userName?.trim().charAt(0).toUpperCase();

  return (
    <View className="flex-row items-center justify-between px-5 pt-2 pb-3">
      <View className="flex-row items-center gap-2.5">
        <Button
          isIconOnly
          variant="outline"
          size="sm"
          onPress={onMenuPress}
          accessibilityLabel="Open conversation history"
          className="h-10 w-10 rounded-full border-[#F1F5F9] bg-white"
        >
          <MenuIcon size={18} color="#111827" />
        </Button>

        {showMiniMascot ? (
          <View className="h-10 flex-row items-center gap-2 rounded-full border border-[#F1F5F9] bg-white px-2.5">
            <Mascot size={26} state={mascotState} interactive />
            <Text className="font-sans text-[12px] font-semibold text-[#111827]">Nemo</Text>
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onPress={onNewChatPress}
          accessibilityLabel="New chat"
          className="h-10 rounded-full border-[#F1F5F9] bg-white px-3.5"
        >
          <NewChatIcon size={17} color="#111827" />
          <Button.Label className="font-sans text-[13px] font-medium text-[#111827]">
            New Chat
          </Button.Label>
        </Button>

        <Pressable
          onPress={onProfilePress}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          className="active:opacity-80"
        >
          <Avatar
            size="sm"
            alt={userName ?? "Profile"}
            className="h-10 w-10 border border-[#E5E7EB] bg-[#EFF6FF]"
          >
            <Avatar.Fallback>
              {initial ? (
                <Text className="font-sans text-[14px] font-bold text-[#0047FF]">{initial}</Text>
              ) : (
                <UserProfileIcon size={18} color="#0047FF" />
              )}
            </Avatar.Fallback>
          </Avatar>
        </Pressable>
      </View>
    </View>
  );
}

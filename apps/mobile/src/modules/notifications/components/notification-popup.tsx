import { type Href, useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowUpRight, Bell, CheckCircle, Sparkles, Xmark } from "reicon-react-native";
import { useNotificationsStore } from "../store/notifications.store";

const TONE_STYLES = {
  warning: {
    cardBg: "#FFD4DF",
    iconBg: "#FFFFFF",
    iconColor: "#BE123C",
  },
  positive: {
    cardBg: "#C2F7D9",
    iconBg: "#FFFFFF",
    iconColor: "#047857",
  },
  info: {
    cardBg: "#DCEBFF",
    iconBg: "#FFFFFF",
    iconColor: "#1D4ED8",
  },
} as const;

export function NotificationPopup() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activePopup, dismissPopup, markAsRead } = useNotificationsStore();

  useEffect(() => {
    if (!activePopup) return;
    const timer = setTimeout(() => {
      dismissPopup();
    }, 4500);
    return () => clearTimeout(timer);
  }, [activePopup, dismissPopup]);

  if (!activePopup) return null;

  const style = TONE_STYLES[activePopup.tone] ?? TONE_STYLES.info;

  const handlePress = () => {
    const target = activePopup;
    dismissPopup();
    void markAsRead(target.id);
    if (target.route?.startsWith("/")) {
      router.push(target.route as Href);
    } else {
      router.push("/notifications" as Href);
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.duration(260)}
      exiting={FadeOutUp.duration(200)}
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 9999,
      }}
    >
      <Pressable
        onPress={handlePress}
        style={{
          backgroundColor: style.cardBg,
          shadowColor: "#111827",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.14,
          shadowRadius: 16,
          elevation: 8,
        }}
        className="flex-row items-center gap-3 rounded-3xl border border-black/5 px-4 py-3.5"
      >
        <View
          style={{ backgroundColor: style.iconBg }}
          className="h-10 w-10 items-center justify-center rounded-2xl"
        >
          {activePopup.tone === "warning" ? (
            <ArrowUpRight size={18} color={style.iconColor} />
          ) : activePopup.tone === "positive" ? (
            <CheckCircle size={18} color={style.iconColor} />
          ) : activePopup.type === "system" ? (
            <Sparkles size={18} color={style.iconColor} />
          ) : (
            <Bell size={18} color={style.iconColor} />
          )}
        </View>

        <View className="flex-1">
          <Text numberOfLines={1} className="font-sans text-[14px] font-bold text-[#111827]">
            {activePopup.title}
          </Text>
          <Text numberOfLines={2} className="font-sans mt-0.5 text-[12px] leading-4 text-[#1F2937]">
            {activePopup.body}
          </Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            dismissPopup();
          }}
          hitSlop={10}
          accessibilityLabel="Dismiss notification"
          className="h-7 w-7 items-center justify-center rounded-full bg-white/70"
        >
          <Xmark size={14} color="#111827" />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

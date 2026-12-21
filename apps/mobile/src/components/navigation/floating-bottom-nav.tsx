import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChartBarTrendUp, Home, Settings, User } from "reicon-react-native";
import { Mascot, type MascotState, useMascotStore } from "@/components/mascot";
import { getUserPreferences } from "@/modules/settings/api/user.api";

type TabBarProps = {
  state: {
    index: number;
    routes: readonly { key: string; name: string }[];
  };
  navigateToTab?: (routeKey: string) => void;
};

const TAB_CONFIG = [
  { name: "dashboard", label: "Dashboard" },
  { name: "transactions", label: "Income & Expense" },
  { name: "ai", label: "Nemo AI" },
  { name: "profile", label: "Profile" },
  { name: "settings", label: "Settings" },
] as const;

const MASCOT_THOUGHTS: readonly { text: string; state: MascotState }[] = [
  { text: "Ask me to log an expense!", state: "excited" },
  { text: "Thinking about your savings...", state: "thinking" },
  { text: "Want a quick budget check?", state: "curious" },
  { text: "Tap me to chat or speak!", state: "speaking" },
  { text: "Crunching your spending...", state: "working" },
];

const TAB_BUTTON_SIZE = 40;
const TAB_GAP = 8;
const TAB_STEP = TAB_BUTTON_SIZE + TAB_GAP;

export function FloatingBottomNav({ state, navigateToTab }: TabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentRouteName = state.routes[state.index]?.name;
  const activeTabIndex = Math.max(
    0,
    TAB_CONFIG.findIndex((t) => t.name === currentRouteName),
  );
  const pillTranslateX = useSharedValue(activeTabIndex * TAB_STEP);
  const [thoughtIndex, setThoughtIndex] = useState(0);
  const thinkingCloudEnabled = useMascotStore((s) => s.thinkingCloudEnabled);
  const setThinkingCloudEnabled = useMascotStore((s) => s.setThinkingCloudEnabled);

  useEffect(() => {
    let active = true;
    void getUserPreferences()
      .then((prefs) => {
        if (active) setThinkingCloudEnabled(prefs.aiTipsEnabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setThinkingCloudEnabled]);

  useEffect(() => {
    pillTranslateX.value = withSpring(activeTabIndex * TAB_STEP, {
      damping: 18,
      stiffness: 220,
      mass: 0.7,
    });
  }, [activeTabIndex, pillTranslateX]);

  useEffect(() => {
    if (currentRouteName === "ai" || !thinkingCloudEnabled) return;
    const interval = setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % MASCOT_THOUGHTS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [currentRouteName, thinkingCloudEnabled]);

  const animatedPillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillTranslateX.value }],
  }));

  const bottomOffset = Math.max(insets.bottom, 26);

  if (currentRouteName === "ai") {
    return null;
  }

  const currentThought = MASCOT_THOUGHTS[thoughtIndex % MASCOT_THOUGHTS.length];
  const aiRoute = state.routes.find((r) => r.name === "ai");

  const handleOpenAi = () => {
    if (aiRoute && navigateToTab) {
      navigateToTab(aiRoute.key);
    } else {
      router.navigate("/ai");
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", left: 0, right: 0, bottom: bottomOffset }}
      className="items-center px-6"
    >
      {/* Mascot Thinking Cloud Bubble */}
      {thinkingCloudEnabled ? (
        <View
          pointerEvents="box-none"
          style={{ zIndex: 10, marginBottom: -7 }}
          className="items-center"
        >
          <Pressable
            onPress={handleOpenAi}
            accessibilityRole="button"
            accessibilityLabel={`Nemo AI: ${currentThought.text}`}
            style={{
              shadowColor: "#111827",
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.12,
              shadowRadius: 8,
              elevation: 2,
            }}
            className="max-w-[220px] rounded-2xl border border-[#E5E7EB] bg-white px-3 py-1 active:opacity-80"
          >
            <Animated.View
              key={thoughtIndex}
              entering={FadeIn.duration(240)}
              exiting={FadeOut.duration(180)}
            >
              <Text
                numberOfLines={1}
                className="font-sans text-center text-[11px] font-semibold text-[#111827]"
              >
                {currentThought.text}
              </Text>
            </Animated.View>
          </Pressable>

          {/* 3 curved cloud trailing dots emerging from the mascot */}
          <View
            pointerEvents="none"
            style={{ transform: [{ translateX: 8 }] }}
            className="mt-0.5 h-2 w-2 rounded-full border border-[#E5E7EB] bg-white"
          />
          <View
            pointerEvents="none"
            style={{ transform: [{ translateX: 4 }] }}
            className="mt-0.5 h-1.5 w-1.5 rounded-full border border-[#E5E7EB] bg-white"
          />
          <View
            pointerEvents="none"
            style={{ transform: [{ translateX: 1 }] }}
            className="mt-1 h-0.75 w-0.75 rounded-full border border-[#E5E7EB] bg-white"
          />
        </View>
      ) : null}

      <View className="h-[56px] flex-row items-center justify-center rounded-full bg-[#111827] px-3">
        <View className="relative flex-row items-center gap-2">
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                left: 0,
                width: TAB_BUTTON_SIZE,
                height: TAB_BUTTON_SIZE,
              },
              animatedPillStyle,
            ]}
            className="rounded-full bg-white/20"
          />

          {TAB_CONFIG.map((tab) => {
            const route = state.routes.find((r) => r.name === tab.name);
            if (!route) return null;

            const isFocused = currentRouteName === tab.name;

            const onPress = () => {
              if (!isFocused) {
                if (navigateToTab) {
                  navigateToTab(route.key);
                } else {
                  router.navigate(`/${tab.name}`);
                }
              }
            };

            const iconColor = isFocused ? "#FFFFFF" : "rgba(255, 255, 255, 0.68)";
            const weight = isFocused ? "Filled" : "Outline";

            return (
              <Pressable
                key={tab.name}
                onPress={onPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={tab.label}
                style={{ width: TAB_BUTTON_SIZE, height: TAB_BUTTON_SIZE }}
                className="items-center justify-center rounded-full active:opacity-75"
              >
                {tab.name === "dashboard" ? (
                  <Home size={20} color={iconColor} weight={weight} />
                ) : tab.name === "transactions" ? (
                  <ChartBarTrendUp size={20} color={iconColor} weight={weight} />
                ) : tab.name === "ai" ? (
                  <View pointerEvents="none">
                    <Mascot
                      size={32}
                      state={thinkingCloudEnabled ? currentThought.state : "idle"}
                      interactive={false}
                    />
                  </View>
                ) : tab.name === "profile" ? (
                  <User size={20} color={iconColor} weight={weight} />
                ) : (
                  <Settings size={20} color={iconColor} weight={weight} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

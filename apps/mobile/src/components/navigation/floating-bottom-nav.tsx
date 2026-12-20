import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChartBarTrendUp, FaceSmile, Home, Settings, User } from "reicon-react-native";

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

  useEffect(() => {
    pillTranslateX.value = withSpring(activeTabIndex * TAB_STEP, {
      damping: 18,
      stiffness: 220,
      mass: 0.7,
    });
  }, [activeTabIndex, pillTranslateX]);

  const animatedPillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillTranslateX.value }],
  }));

  const bottomOffset = Math.max(insets.bottom, 26);

  if (currentRouteName === "ai") {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", left: 0, right: 0, bottom: bottomOffset }}
      className="items-center px-6"
    >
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
                  <FaceSmile size={28} color={iconColor} weight={weight} />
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

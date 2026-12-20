import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChartBarTrendUp, FaceScanCircle, Home, Settings, User } from "reicon-react-native";

type TabBarProps = {
  state: {
    index: number;
    routes: ReadonlyArray<{ key: string; name: string }>;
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

export function FloatingBottomNav({ state, navigateToTab }: TabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentRouteName = state.routes[state.index]?.name;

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
      <View className="h-[56px] flex-row items-center justify-center gap-2 rounded-full bg-[#111827] px-3">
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
              className={`h-10 w-10 items-center justify-center rounded-full active:opacity-75 ${
                isFocused ? "bg-white/20" : ""
              }`}
            >
              {tab.name === "dashboard" ? (
                <Home size={20} color={iconColor} weight={weight} />
              ) : tab.name === "transactions" ? (
                <ChartBarTrendUp size={20} color={iconColor} weight={weight} />
              ) : tab.name === "ai" ? (
                <FaceScanCircle size={24} color={iconColor} weight={weight} />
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
  );
}

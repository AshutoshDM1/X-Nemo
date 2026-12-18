import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SplashCollage } from "../components/splash-collage";

export function SplashIntroScreen() {
  const router = useRouter();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <View className="flex-1 justify-between px-6 pt-8 pb-8">
        <View className="flex-1 items-center justify-center gap-8">
          <SplashCollage />

          <View className="items-center gap-2.5 px-2">
            <Text className="text-center text-[32px] font-bold leading-[38px] tracking-tight text-[#111827]">
              {"Your money, your rules, always."}
            </Text>

            <Text className="text-center text-[14px] leading-5 text-[#6B7280]">
              {"Small savings, big dreams ahead."}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push("/welcome")}
          accessibilityRole="button"
          accessibilityLabel="Get Started"
          className="h-[52px] w-full items-center justify-center rounded-full bg-[#0047FF] active:opacity-80"
        >
          <Text className="text-[15px] font-semibold text-white">Get Started</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

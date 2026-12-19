import { useRouter } from "expo-router";
import { Button } from "heroui-native";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SplashCollage } from "../components/splash-collage";

export function SplashIntroScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <View className="flex-1 justify-between px-6 pt-8 pb-8">
        <View className="flex-1 items-center justify-center gap-8">
          <SplashCollage />

          <View className="items-center gap-2.5 px-2">
            <Text className="font-sans text-center text-[32px] font-bold leading-[38px] tracking-tight text-[#111827]">
              {"Your money, your rules, always."}
            </Text>

            <Text className="font-sans text-center text-[14px] leading-5 text-[#6B7280]">
              {"Small savings, big dreams ahead."}
            </Text>
          </View>
        </View>

        <Button
          variant="primary"
          size="lg"
          onPress={() => router.push("/welcome")}
          accessibilityLabel="Get Started"
          className="h-[52px] w-full rounded-full bg-[#0047FF]"
        >
          <Button.Label className="text-[15px] font-semibold text-white">Get Started</Button.Label>
        </Button>
      </View>
    </SafeAreaView>
  );
}

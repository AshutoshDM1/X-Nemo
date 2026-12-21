import { useRouter } from "expo-router";
import { Button } from "heroui-native";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { SplashCollage } from "../components/splash-collage";

export function SplashIntroScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* Top-right pastel blue organic blob */}
      <View
        pointerEvents="none"
        className="absolute top-0 right-0 z-0"
        style={{ width: 170, height: 190 }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 170 190" fill="none">
          <Path
            d="M32 0H170V172C142 170 120 154 114 128C108 102 92 84 68 74C42 63 26 36 32 0Z"
            fill="#A5D8FF"
          />
        </Svg>
      </View>

      {/* Bottom-left pastel yellow organic blob */}
      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 z-0"
        style={{ width: 185, height: 180 }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 185 180" fill="none">
          <Path
            d="M0 18C34 12 62 32 76 62C90 92 122 108 152 132C168 145 178 162 180 180H0V18Z"
            fill="#FEF08A"
          />
        </Svg>
      </View>

      <View className="z-10 flex-1 justify-between px-6 pt-8 pb-8">
        <View className="flex-1 items-center justify-center gap-7">
          <SplashCollage />

          <View className="w-full items-center gap-3 px-2">
            <View className="w-full items-center gap-1.5">
              <Text className="w-full font-sans text-center text-[34px] font-bold leading-[42px] tracking-tight text-[#111827]">
                Your money,
              </Text>
              <View className="rounded-full bg-[#FEF08A] px-6 py-1.5">
                <Text className="font-sans text-center text-[34px] font-bold leading-[42px] tracking-tight text-[#111827]">
                  in control.
                </Text>
              </View>
            </View>

            <Text className="w-full font-sans mt-1 text-center text-[15px] leading-[22px] text-[#4B5563]">
              {"Track, plan and grow your\nfinances with Nemo."}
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

import { useRouter } from "expo-router";
import { Button } from "heroui-native";
import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { SplashCollage } from "../components/splash-collage";

export function SplashIntroScreen() {
  const router = useRouter();

  const topBlobDrift = useSharedValue(0);
  const bottomBlobDrift = useSharedValue(0);
  const pillScale = useSharedValue(0.86);

  useEffect(() => {
    topBlobDrift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    bottomBlobDrift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    pillScale.value = withSpring(1, { damping: 11, stiffness: 170 });
  }, [bottomBlobDrift, pillScale, topBlobDrift]);

  const topBlobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: topBlobDrift.value * -8 },
      { translateY: topBlobDrift.value * 10 },
      { scale: 1 + topBlobDrift.value * 0.05 },
    ],
  }));

  const bottomBlobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bottomBlobDrift.value * 10 },
      { translateY: bottomBlobDrift.value * -8 },
      { scale: 1 + bottomBlobDrift.value * 0.05 },
    ],
  }));

  const pillAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pillScale.value }],
  }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {/* Top-right pastel blue organic blob */}
      <Animated.View
        pointerEvents="none"
        className="absolute top-0 right-0 z-0"
        style={[{ width: 170, height: 190 }, topBlobStyle]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 170 190" fill="none">
          <Path
            d="M32 0H170V172C142 170 120 154 114 128C108 102 92 84 68 74C42 63 26 36 32 0Z"
            fill="#A5D8FF"
          />
        </Svg>
      </Animated.View>

      {/* Bottom-left pastel yellow organic blob */}
      <Animated.View
        pointerEvents="none"
        className="absolute bottom-0 left-0 z-0"
        style={[{ width: 185, height: 180 }, bottomBlobStyle]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 185 180" fill="none">
          <Path
            d="M0 18C34 12 62 32 76 62C90 92 122 108 152 132C168 145 178 162 180 180H0V18Z"
            fill="#FEF08A"
          />
        </Svg>
      </Animated.View>

      <View className="z-10 flex-1 justify-between px-6 pt-8 pb-8">
        <View className="flex-1 items-center justify-center gap-7">
          <SplashCollage />

          <View className="w-full items-center gap-3 px-2">
            <View className="w-full items-center gap-1.5">
              <Animated.Text
                entering={FadeInDown.delay(220).duration(500).easing(Easing.out(Easing.cubic))}
                className="w-full font-sans text-center text-[34px] font-bold leading-[42px] tracking-tight text-[#111827]"
              >
                Your money,
              </Animated.Text>
              <Animated.View
                entering={FadeInDown.delay(340).duration(500).easing(Easing.out(Easing.cubic))}
                style={pillAnimatedStyle}
                className="rounded-full bg-[#FEF08A] px-6 py-1.5"
              >
                <Text className="font-sans text-center text-[34px] font-bold leading-[42px] tracking-tight text-[#111827]">
                  in control.
                </Text>
              </Animated.View>
            </View>

            <Animated.Text
              entering={FadeInDown.delay(460).duration(500).easing(Easing.out(Easing.cubic))}
              className="w-full font-sans mt-1 text-center text-[15px] leading-[22px] text-[#4B5563]"
            >
              {"Track, plan and grow your\nfinances with Nemo."}
            </Animated.Text>
          </View>
        </View>

        <Animated.View
          entering={FadeInDown.delay(580).duration(500).easing(Easing.out(Easing.cubic))}
        >
          <Button
            variant="primary"
            size="lg"
            onPress={() => router.push("/welcome")}
            accessibilityLabel="Get Started"
            className="h-[52px] w-full rounded-full bg-[#111827]"
          >
            <Button.Label className="text-[15px] font-semibold text-white">
              Get Started
            </Button.Label>
          </Button>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

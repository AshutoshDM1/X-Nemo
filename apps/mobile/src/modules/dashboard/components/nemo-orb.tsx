import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";

const NEMO_MASCOT = require("@/assets/mascot/nemo-1.webp");

export function NemoOrb() {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const orbScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1.04],
  });

  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });

  return (
    <View className="h-[132px] w-[132px] items-center justify-center">
      <Animated.View
        style={{ transform: [{ scale: haloScale }] }}
        className="absolute h-[126px] w-[126px] rounded-full bg-[#3B82F6]/15"
      />
      <Animated.View
        style={{ transform: [{ scale: orbScale }] }}
        className="h-[104px] w-[104px] items-center justify-center rounded-full border border-[#93C5FD]/50 bg-[#EFF6FF] shadow-sm"
      >
        <Image
          source={NEMO_MASCOT}
          style={{ width: 84, height: 84 }}
          contentFit="contain"
          accessibilityLabel="Nemo AI companion"
        />
      </Animated.View>
    </View>
  );
}

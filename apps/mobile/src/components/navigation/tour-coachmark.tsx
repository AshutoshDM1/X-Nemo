import { Button } from "heroui-native";
import { useEffect } from "react";
import { Modal, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Mascot } from "@/components/mascot";

export function TourSpotlightRing({
  active,
  className = "-inset-1.5 rounded-full border-2 border-[#0047FF]",
}: {
  active: boolean;
  className?: string;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: 1350, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );
  }, [active, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: active ? (1 - pulse.value) * 0.72 : 0,
    transform: [{ scale: 1 + pulse.value * 0.16 }],
  }));

  if (!active) return null;

  return (
    <Animated.View pointerEvents="none" style={ringStyle} className={`absolute ${className}`} />
  );
}

export function TourTooltip({
  label,
  align = "center",
  arrowOffsetX = 0,
}: {
  label: string;
  align?: "center" | "right";
  arrowOffsetX?: number;
}) {
  const bob = useSharedValue(0);

  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 680, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 680, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [bob]);

  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(240)}
      exiting={FadeOutDown.duration(140)}
      style={bobStyle}
      className={`mb-2 ${align === "right" ? "items-end" : "items-center"}`}
    >
      <View
        style={{
          shadowColor: "#111827",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.18,
          shadowRadius: 12,
          elevation: 6,
        }}
        className="rounded-full bg-[#111827] px-3.5 py-1.5"
      >
        <Text className="font-sans text-[12px] font-semibold text-white">{label}</Text>
      </View>
      <View
        style={{
          width: 0,
          height: 0,
          marginRight: align === "right" ? 14 : 0,
          transform: [{ translateX: arrowOffsetX }],
          borderLeftWidth: 6,
          borderRightWidth: 6,
          borderTopWidth: 6,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderTopColor: "#111827",
        }}
      />
    </Animated.View>
  );
}

export function TourCard({
  stepLabel,
  title,
  description,
  primaryLabel = "Next",
  onPrimaryPress,
  onSkipPress,
}: {
  stepLabel: string;
  title: string;
  description: string;
  primaryLabel?: string;
  onPrimaryPress: () => void;
  onSkipPress?: () => void;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(280).easing(Easing.out(Easing.cubic))}
      exiting={FadeOutDown.duration(160)}
      style={{
        shadowColor: "#111827",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14,
        shadowRadius: 20,
        elevation: 10,
      }}
      className="w-full gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#EFF6FF]">
          <Mascot size={36} state="happy" interactive={false} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#0047FF]">
            Quick Tour · {stepLabel}
          </Text>
          <Text className="font-sans text-[15px] font-bold text-[#111827]">{title}</Text>
        </View>
      </View>

      <Text className="font-sans text-[13.5px] leading-5 text-[#4B5563]">{description}</Text>

      <View className="flex-row items-center justify-between gap-2 pt-0.5">
        {onSkipPress ? (
          <Button variant="ghost" size="sm" onPress={onSkipPress} className="h-9 rounded-full px-3">
            <Button.Label className="font-sans text-[12.5px] font-semibold text-[#6B7280]">
              Skip tour
            </Button.Label>
          </Button>
        ) : (
          <View />
        )}

        <Button
          variant="primary"
          size="sm"
          onPress={onPrimaryPress}
          className="h-10 rounded-full bg-[#111827] px-5"
        >
          <Button.Label className="font-sans text-[13px] font-semibold text-white">
            {primaryLabel}
          </Button.Label>
        </Button>
      </View>
    </Animated.View>
  );
}

export function TourCongratsModal({
  visible,
  onStartVoiceChat,
  onExploreChat,
}: {
  visible: boolean;
  onStartVoiceChat: () => void;
  onExploreChat: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onExploreChat}>
      <Animated.View
        entering={FadeIn.duration(220)}
        exiting={FadeOut.duration(160)}
        className="flex-1 items-center justify-center bg-black/40 px-6"
      >
        <Animated.View
          entering={FadeInDown.duration(300).easing(Easing.out(Easing.cubic))}
          className="w-full max-w-[340px] items-center gap-4 rounded-[32px] bg-white px-6 pt-7 pb-6"
        >
          <Mascot size={112} state="happy" interactive={false} />

          <View className="items-center gap-1.5">
            <Text className="font-sans text-center text-[22px] font-bold tracking-tight text-[#111827]">
              You&apos;re all set! 🎉
            </Text>
            <Text className="font-sans text-center text-[14px] leading-5 text-[#4B5563]">
              Congrats on completing your setup. Start talking with Nemo anytime to track expenses,
              check budgets, and plan your savings.
            </Text>
          </View>

          <View className="w-full gap-2 pt-1">
            <Button
              variant="primary"
              size="lg"
              onPress={onStartVoiceChat}
              className="h-[50px] w-full rounded-full bg-[#111827]"
            >
              <Button.Label className="font-sans text-[14.5px] font-semibold text-white">
                Start Voice Chat
              </Button.Label>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onPress={onExploreChat}
              className="h-9 self-center rounded-full px-4"
            >
              <Button.Label className="font-sans text-[13px] font-semibold text-[#6B7280]">
                Explore Chat
              </Button.Label>
            </Button>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

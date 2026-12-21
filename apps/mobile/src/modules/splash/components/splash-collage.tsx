import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { Mascot, type MascotState } from "@/components/mascot";

const SPLASH_MASCOT_STATES: readonly MascotState[] = [
  "happy",
  "thinking",
  "surprised",
  "listening",
  "idle",
];

function FloatingTile({
  children,
  className,
  baseRotateDeg,
  delayMs,
  floatDistance = 7,
  floatDurationMs = 2400,
  wobbleDeg = 4,
}: {
  children: React.ReactNode;
  className: string;
  baseRotateDeg: number;
  delayMs: number;
  floatDistance?: number;
  floatDurationMs?: number;
  wobbleDeg?: number;
}) {
  const enter = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    enter.value = withDelay(delayMs, withSpring(1, { damping: 12, stiffness: 150, mass: 0.9 }));
    float.value = withDelay(
      delayMs + 250,
      withRepeat(
        withSequence(
          withTiming(1, { duration: floatDurationMs, easing: Easing.inOut(Easing.sin) }),
          withTiming(-1, { duration: floatDurationMs, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [delayMs, enter, float, floatDurationMs]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateY: (1 - enter.value) * 18 + float.value * floatDistance },
      { rotate: `${baseRotateDeg + float.value * wobbleDeg}deg` },
      { scale: 0.6 + enter.value * 0.4 },
    ],
  }));

  return (
    <Animated.View style={animatedStyle} className={className}>
      {children}
    </Animated.View>
  );
}

function WalletIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7.5A2.5 2.5 0 0 1 6.5 5h10A2.5 2.5 0 0 1 19 7.5V9h-3.5A2.5 2.5 0 0 0 13 11.5v1A2.5 2.5 0 0 0 15.5 15H19v1.5A2.5 2.5 0 0 1 16.5 19h-10A2.5 2.5 0 0 1 4 16.5v-9Z"
        stroke="#1E1B18"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M15.5 10.5H20a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4.5a1.5 1.5 0 0 1 0-3Z"
        stroke="#1E1B18"
        strokeWidth={1.8}
      />
      <Circle cx={16} cy={12.5} r={0.8} fill="#1E1B18" />
    </Svg>
  );
}

function BarChartIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
      <Rect x={4.5} y={13} width={3.2} height={6} rx={1.2} fill="#2E1035" />
      <Rect x={10.4} y={9.5} width={3.2} height={9.5} rx={1.2} fill="#2E1035" />
      <Rect x={16.3} y={5.5} width={3.2} height={13.5} rx={1.2} fill="#2E1035" />
    </Svg>
  );
}

function PieChartIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={7.5} stroke="#14532D" strokeWidth={1.8} />
      <Path
        d="M12 4.5V12l6.2 4.2M12 12l6.8-2.2"
        stroke="#14532D"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ReceiptIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 4.5h11v15l-2.2-1.5-2.2 1.5-2.2-1.5-2.2 1.5-2.2-1.5v-15Z"
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Line
        x1={9.5}
        y1={9}
        x2={14.5}
        y2={9}
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1={9.5}
        y1={12.5}
        x2={13}
        y2={12.5}
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SplashCollage() {
  const mascotEnter = useSharedValue(0);
  const sparklePulse = useSharedValue(0);

  useEffect(() => {
    mascotEnter.value = withSpring(1, { damping: 11, stiffness: 145, mass: 0.9 });
    sparklePulse.value = withDelay(
      320,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [mascotEnter, sparklePulse]);

  const mascotAnimatedStyle = useAnimatedStyle(() => ({
    opacity: mascotEnter.value,
    transform: [{ scale: 0.68 + mascotEnter.value * 0.32 }],
  }));

  const sparkleAnimatedStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + sparklePulse.value * 0.45,
    transform: [
      { scale: 0.9 + sparklePulse.value * 0.16 },
      { translateX: sparklePulse.value * 2 },
      { translateY: sparklePulse.value * -2 },
    ],
  }));

  return (
    <View className="relative h-[260px] w-[300px] items-center justify-center">
      {/* Top-right blue sparkle lines */}
      <Animated.View style={sparkleAnimatedStyle} className="absolute top-[16px] right-[52px] z-20">
        <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
          <Line
            x1={8}
            y1={22}
            x2={16}
            y2={8}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <Line
            x1={19}
            y1={28}
            x2={34}
            y2={16}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <Line
            x1={23}
            y1={36}
            x2={39}
            y2={33}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Top-left yellow wallet tile */}
      <FloatingTile
        baseRotateDeg={-14}
        delayMs={120}
        floatDistance={6}
        floatDurationMs={2300}
        wobbleDeg={3.5}
        className="absolute top-[10px] left-[54px] z-10 h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[#FEF08A]"
      >
        <WalletIcon />
      </FloatingTile>

      {/* Mid-left pink bar chart tile */}
      <FloatingTile
        baseRotateDeg={-18}
        delayMs={210}
        floatDistance={8}
        floatDurationMs={2700}
        wobbleDeg={-4}
        className="absolute top-[86px] left-[16px] z-20 h-[66px] w-[66px] items-center justify-center rounded-[20px] bg-[#F5C2FA]"
      >
        <BarChartIcon />
      </FloatingTile>

      {/* Mid-right green pie chart tile */}
      <FloatingTile
        baseRotateDeg={14}
        delayMs={180}
        floatDistance={7}
        floatDurationMs={2550}
        wobbleDeg={3.5}
        className="absolute top-[88px] right-[16px] z-10 h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[#A7F3D0]"
      >
        <PieChartIcon />
      </FloatingTile>

      {/* Center Mascot */}
      <Animated.View style={mascotAnimatedStyle} className="z-20 items-center justify-center">
        <Mascot size={126} cycleStates={SPLASH_MASCOT_STATES} cycleIntervalMs={3000} interactive />
      </Animated.View>

      {/* Bottom-right blue receipt tile */}
      <FloatingTile
        baseRotateDeg={-12}
        delayMs={270}
        floatDistance={6.5}
        floatDurationMs={2900}
        wobbleDeg={-3.5}
        className="absolute right-[52px] bottom-[34px] z-30 h-[64px] w-[64px] items-center justify-center rounded-[18px] bg-[#BAE6FD]"
      >
        <ReceiptIcon />
      </FloatingTile>
    </View>
  );
}

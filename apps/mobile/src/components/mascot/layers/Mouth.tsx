import Animated, { type SharedValue, useAnimatedProps } from "react-native-reanimated";
import { Circle, Ellipse, Path } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";
import type { MascotMouthMode } from "../mascot.types";

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

type MouthProps = {
  mouthMode: MascotMouthMode;
  mouthOpenness: SharedValue<number>;
};

export function Mouth({ mouthMode, mouthOpenness }: MouthProps) {
  const speakingProps = useAnimatedProps(() => ({
    rx: 6.5 + mouthOpenness.value * 4.5,
    ry: 2.2 + mouthOpenness.value * 6.8,
  }));

  if (mouthMode === "none") {
    return null;
  }

  if (mouthMode === "speaking") {
    return (
      <AnimatedEllipse
        cx={100}
        cy={124}
        fill={MASCOT_COLORS.mouthFill}
        animatedProps={speakingProps}
      />
    );
  }

  if (mouthMode === "happy") {
    return (
      <Path
        d="M 88 120 Q 100 134 112 120"
        fill="none"
        stroke={MASCOT_COLORS.mouthStroke}
        strokeWidth={4}
        strokeLinecap="round"
      />
    );
  }

  if (mouthMode === "sad") {
    return (
      <Path
        d="M 89 129 Q 100 120 111 129"
        fill="none"
        stroke={MASCOT_COLORS.mouthStroke}
        strokeWidth={3.8}
        strokeLinecap="round"
      />
    );
  }

  if (mouthMode === "surprised") {
    return <Ellipse cx={100} cy={125} rx={6.5} ry={8.5} fill={MASCOT_COLORS.mouthFill} />;
  }

  if (mouthMode === "sleeping") {
    return <Circle cx={100} cy={124} r={3.5} fill={MASCOT_COLORS.mouthFill} opacity={0.85} />;
  }

  if (mouthMode === "error") {
    return (
      <Path
        d="M 87 125 Q 93.5 120 100 125 T 113 125"
        fill="none"
        stroke={MASCOT_COLORS.mouthStroke}
        strokeWidth={3.8}
        strokeLinecap="round"
      />
    );
  }

  return null;
}

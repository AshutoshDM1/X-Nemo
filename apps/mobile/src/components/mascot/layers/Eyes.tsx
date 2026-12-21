import Animated, { type SharedValue, useAnimatedProps } from "react-native-reanimated";
import { Circle, Ellipse, Path } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";
import type { MascotEyeMode } from "../mascot.types";

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type EyesProps = {
  eyeMode: MascotEyeMode;
  eyeScaleX: SharedValue<number>;
  eyeScaleY: SharedValue<number>;
  blinkScaleY: SharedValue<number>;
  pupilOffsetX: SharedValue<number>;
  pupilOffsetY: SharedValue<number>;
};

const LEFT_EYE_X = 70;
const RIGHT_EYE_X = 130;
const EYE_Y = 95;
const BASE_EYE_RADIUS = 15.5;

export function Eyes({
  eyeMode,
  eyeScaleX,
  eyeScaleY,
  blinkScaleY,
  pupilOffsetX,
  pupilOffsetY,
}: EyesProps) {
  const leftEyeProps = useAnimatedProps(() => ({
    cx: LEFT_EYE_X + pupilOffsetX.value * 0.65,
    cy: EYE_Y + pupilOffsetY.value * 0.65,
    rx: BASE_EYE_RADIUS * eyeScaleX.value,
    ry: Math.max(1.2, BASE_EYE_RADIUS * eyeScaleY.value * blinkScaleY.value),
  }));

  const rightEyeProps = useAnimatedProps(() => ({
    cx: RIGHT_EYE_X + pupilOffsetX.value * 0.65,
    cy: EYE_Y + pupilOffsetY.value * 0.65,
    rx: BASE_EYE_RADIUS * eyeScaleX.value,
    ry: Math.max(1.2, BASE_EYE_RADIUS * eyeScaleY.value * blinkScaleY.value),
  }));

  const leftMainCatchlightProps = useAnimatedProps(() => ({
    cx: LEFT_EYE_X - 4.5 + pupilOffsetX.value,
    cy: EYE_Y - 5.5 + pupilOffsetY.value,
    rx: 4.8 * eyeScaleX.value,
    ry: Math.max(0.4, 3.8 * eyeScaleY.value * blinkScaleY.value),
    opacity: blinkScaleY.value > 0.35 ? 1 : 0,
  }));

  const leftSmallCatchlightProps = useAnimatedProps(() => ({
    cx: LEFT_EYE_X + 6 + pupilOffsetX.value,
    cy: EYE_Y + 0.5 + pupilOffsetY.value,
    r: 1.9 * Math.min(eyeScaleX.value, eyeScaleY.value),
    opacity: blinkScaleY.value > 0.35 ? 1 : 0,
  }));

  const rightMainCatchlightProps = useAnimatedProps(() => ({
    cx: RIGHT_EYE_X - 4.5 + pupilOffsetX.value,
    cy: EYE_Y - 5.5 + pupilOffsetY.value,
    rx: 4.8 * eyeScaleX.value,
    ry: Math.max(0.4, 3.8 * eyeScaleY.value * blinkScaleY.value),
    opacity: blinkScaleY.value > 0.35 ? 1 : 0,
  }));

  const rightSmallCatchlightProps = useAnimatedProps(() => ({
    cx: RIGHT_EYE_X + 6 + pupilOffsetX.value,
    cy: EYE_Y + 0.5 + pupilOffsetY.value,
    r: 1.9 * Math.min(eyeScaleX.value, eyeScaleY.value),
    opacity: blinkScaleY.value > 0.35 ? 1 : 0,
  }));

  if (eyeMode === "happy") {
    return (
      <>
        <Path
          d="M 55 96 Q 70 80 85 96"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={5.2}
          strokeLinecap="round"
        />
        <Path
          d="M 115 96 Q 130 80 145 96"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={5.2}
          strokeLinecap="round"
        />
      </>
    );
  }

  if (eyeMode === "sleeping") {
    return (
      <>
        <Path
          d="M 55 95 Q 70 106 85 95"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={4.6}
          strokeLinecap="round"
        />
        <Path
          d="M 115 95 Q 130 106 145 95"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={4.6}
          strokeLinecap="round"
        />
      </>
    );
  }

  if (eyeMode === "error") {
    return (
      <>
        <Path
          d="M 61 87 L 79 103 M 79 87 L 61 103"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={4.8}
          strokeLinecap="round"
        />
        <Path
          d="M 121 87 L 139 103 M 139 87 L 121 103"
          fill="none"
          stroke={MASCOT_COLORS.eyeBase}
          strokeWidth={4.8}
          strokeLinecap="round"
        />
      </>
    );
  }

  return (
    <>
      <AnimatedEllipse fill={MASCOT_COLORS.eyeBase} animatedProps={leftEyeProps} />
      <AnimatedEllipse
        fill={MASCOT_COLORS.catchlight}
        transform={`rotate(-18 ${LEFT_EYE_X - 4.5} ${EYE_Y - 5.5})`}
        animatedProps={leftMainCatchlightProps}
      />
      <AnimatedCircle fill={MASCOT_COLORS.catchlight} animatedProps={leftSmallCatchlightProps} />

      <AnimatedEllipse fill={MASCOT_COLORS.eyeBase} animatedProps={rightEyeProps} />
      <AnimatedEllipse
        fill={MASCOT_COLORS.catchlight}
        transform={`rotate(-18 ${RIGHT_EYE_X - 4.5} ${EYE_Y - 5.5})`}
        animatedProps={rightMainCatchlightProps}
      />
      <AnimatedCircle fill={MASCOT_COLORS.catchlight} animatedProps={rightSmallCatchlightProps} />
    </>
  );
}

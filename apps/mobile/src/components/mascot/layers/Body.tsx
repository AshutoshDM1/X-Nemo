import Animated, { type SharedValue, useAnimatedProps } from "react-native-reanimated";
import { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type BodyProps = {
  haloOpacity: SharedValue<number>;
  haloScale: SharedValue<number>;
  breath: SharedValue<number>;
  audioPulse: SharedValue<number>;
};

export function Body({ haloOpacity, haloScale, breath, audioPulse }: BodyProps) {
  const haloProps = useAnimatedProps(() => ({
    r: 86 * haloScale.value + breath.value * 4 + audioPulse.value * 9,
    opacity: Math.min(0.45, haloOpacity.value + breath.value * 0.05 + audioPulse.value * 0.16),
  }));

  return (
    <>
      <Defs>
        <RadialGradient id="nemoBodyGrad" cx="34%" cy="28%" rx="72%" ry="72%">
          <Stop offset="0%" stopColor={MASCOT_COLORS.bodyHighlight} />
          <Stop offset="45%" stopColor={MASCOT_COLORS.bodyMid} />
          <Stop offset="85%" stopColor={MASCOT_COLORS.bodyDeep} />
          <Stop offset="100%" stopColor={MASCOT_COLORS.bodyRim} />
        </RadialGradient>
      </Defs>

      <AnimatedCircle cx={100} cy={100} fill={MASCOT_COLORS.halo} animatedProps={haloProps} />
      <Circle cx={100} cy={100} r={82} fill="url(#nemoBodyGrad)" />
    </>
  );
}

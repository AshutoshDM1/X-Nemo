import Animated, { type SharedValue, useAnimatedProps } from "react-native-reanimated";
import { Path } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";

const AnimatedPath = Animated.createAnimatedComponent(Path);

type EyebrowsProps = {
  eyebrowOpacity: SharedValue<number>;
  eyebrowOffsetY: SharedValue<number>;
  eyebrowTilt: SharedValue<number>;
};

export function Eyebrows({ eyebrowOpacity, eyebrowOffsetY, eyebrowTilt }: EyebrowsProps) {
  const leftBrowProps = useAnimatedProps(() => {
    const y = 70 + eyebrowOffsetY.value;
    const tilt = eyebrowTilt.value * 0.28;
    return {
      d: `M 56 ${y + tilt} Q 70 ${y - 4 - tilt * 0.4} 84 ${y - tilt}`,
      opacity: eyebrowOpacity.value,
    };
  });

  const rightBrowProps = useAnimatedProps(() => {
    const y = 70 + eyebrowOffsetY.value;
    const tilt = eyebrowTilt.value * 0.28;
    return {
      d: `M 116 ${y - tilt} Q 130 ${y - 4 - tilt * 0.4} 144 ${y + tilt}`,
      opacity: eyebrowOpacity.value,
    };
  });

  return (
    <>
      <AnimatedPath
        fill="none"
        stroke={MASCOT_COLORS.eyebrow}
        strokeWidth={3.6}
        strokeLinecap="round"
        animatedProps={leftBrowProps}
      />
      <AnimatedPath
        fill="none"
        stroke={MASCOT_COLORS.eyebrow}
        strokeWidth={3.6}
        strokeLinecap="round"
        animatedProps={rightBrowProps}
      />
    </>
  );
}

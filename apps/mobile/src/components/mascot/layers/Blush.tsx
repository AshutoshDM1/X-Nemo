import Animated, { type SharedValue, useAnimatedProps } from "react-native-reanimated";
import { Ellipse } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

type BlushProps = {
  blushOpacity: SharedValue<number>;
  blushScale: SharedValue<number>;
};

export function Blush({ blushOpacity, blushScale }: BlushProps) {
  const leftBlushProps = useAnimatedProps(() => ({
    rx: 13.5 * blushScale.value,
    ry: 8.5 * blushScale.value,
    opacity: blushOpacity.value,
  }));

  const rightBlushProps = useAnimatedProps(() => ({
    rx: 13.5 * blushScale.value,
    ry: 8.5 * blushScale.value,
    opacity: blushOpacity.value,
  }));

  return (
    <>
      <AnimatedEllipse
        cx={51}
        cy={114}
        fill={MASCOT_COLORS.blush}
        transform="rotate(-8 51 114)"
        animatedProps={leftBlushProps}
      />
      <AnimatedEllipse
        cx={149}
        cy={114}
        fill={MASCOT_COLORS.blush}
        transform="rotate(8 149 114)"
        animatedProps={rightBlushProps}
      />
    </>
  );
}

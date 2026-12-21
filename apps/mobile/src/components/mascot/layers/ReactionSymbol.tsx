import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Circle, G, Path } from "react-native-svg";
import type { MascotReactionSymbol } from "../mascot.types";

const AnimatedG = Animated.createAnimatedComponent(G);

type ReactionSymbolProps = {
  symbol?: MascotReactionSymbol | null;
  isError?: boolean;
};

export function ReactionSymbol({ symbol, isError = false }: ReactionSymbolProps) {
  const floatY = useSharedValue(0);
  const popScale = useSharedValue(symbol ? 1 : 0);

  useEffect(() => {
    if (!symbol) {
      popScale.value = withTiming(0, { duration: 150 });
      return;
    }

    popScale.value = withSpring(1, { damping: 10, stiffness: 200 });
    floatY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [floatY, popScale, symbol]);

  const groupProps = useAnimatedProps(() => ({
    transform: [{ translateY: floatY.value }, { scale: popScale.value }],
    opacity: popScale.value,
  }));

  if (!symbol) return null;

  const badgeFill =
    symbol === "question"
      ? "#EFF6FF"
      : symbol === "exclamation"
        ? isError
          ? "#FEE2E2"
          : "#FEF09C"
        : "#DCFCE7";

  const strokeColor =
    symbol === "question"
      ? "#0047FF"
      : symbol === "exclamation"
        ? isError
          ? "#DC2626"
          : "#D97706"
        : "#059669";

  return (
    <G transform="translate(172, 24)">
      <AnimatedG animatedProps={groupProps}>
        <Circle cx={0} cy={0} r={19} fill={badgeFill} stroke="#FFFFFF" strokeWidth={2.5} />

        {symbol === "question" ? (
          <>
            <Path
              d="M -5 -4 C -5 -9.5 5.5 -9.5 5.5 -3.5 C 5.5 0.5 0 1 0 5"
              fill="none"
              stroke={strokeColor}
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            <Circle cx={0} cy={10.5} r={1.9} fill={strokeColor} />
          </>
        ) : null}

        {symbol === "exclamation" ? (
          <>
            <Path
              d="M 0 -9.5 L 0 3.5"
              fill="none"
              stroke={strokeColor}
              strokeWidth={3.4}
              strokeLinecap="round"
            />
            <Circle cx={0} cy={9.5} r={2} fill={strokeColor} />
          </>
        ) : null}

        {symbol === "sparkle" ? (
          <Path
            d="M 0 -10 L 2.5 -2.5 L 10 0 L 2.5 2.5 L 0 10 L -2.5 2.5 L -10 0 L -2.5 -2.5 Z"
            fill={strokeColor}
          />
        ) : null}
      </AnimatedG>
    </G>
  );
}

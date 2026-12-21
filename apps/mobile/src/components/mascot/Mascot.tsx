import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Vibration } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg from "react-native-svg";
import { useBlinkAnimation } from "./animations/blink";
import { useExpressionValues } from "./animations/expressions";
import { useIdleMotion } from "./animations/idle";
import { Blush } from "./layers/Blush";
import { Body } from "./layers/Body";
import { Eyebrows } from "./layers/Eyebrows";
import { Eyes } from "./layers/Eyes";
import { Highlight } from "./layers/Highlight";
import { ReactionSymbol } from "./layers/ReactionSymbol";
import { MASCOT_EXPRESSIONS, MASCOT_VIEWBOX_SIZE } from "./mascot.config";
import { useMascotStore } from "./mascot.store";
import type { MascotProps, MascotState } from "./mascot.types";

export function Mascot({
  size = 180,
  state: propState,
  cycleStates,
  cycleIntervalMs = 3000,
  audioLevel: propAudioLevel,
  interactive = true,
  onPress,
}: MascotProps) {
  const storeState = useMascotStore((s) => s.state);
  const storeAudioLevel = useMascotStore((s) => s.audioLevel);
  const touchStore = useMascotStore((s) => s.touch);

  const [cycleIndex, setCycleIndex] = useState(0);
  const [gazeStep, setGazeStep] = useState(0);
  const [reactionState, setReactionState] = useState<MascotState | null>(null);
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasCycle = Boolean(cycleStates && cycleStates.length > 0);
  useEffect(() => {
    if (!cycleStates || cycleStates.length <= 1) {
      setCycleIndex(0);
      return;
    }
    setCycleIndex(0);
    const interval = setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % cycleStates.length);
    }, cycleIntervalMs);
    return () => clearInterval(interval);
  }, [cycleIntervalMs, cycleStates]);

  const cycledState =
    hasCycle && cycleStates ? cycleStates[cycleIndex % cycleStates.length] : undefined;
  const baseState = cycledState ?? propState ?? storeState;
  const activeState = reactionState ?? baseState;
  const audioLevel = propAudioLevel ?? storeAudioLevel;

  const expressionConfig = MASCOT_EXPRESSIONS[activeState];
  const blinkEnabled = expressionConfig.eyeMode === "open" || expressionConfig.eyeMode === "sad";

  const { breath, shakeX } = useIdleMotion(activeState);
  const blinkScaleY = useBlinkAnimation(blinkEnabled);
  const audioPulse = useSharedValue(0);
  const {
    eyeScaleX,
    eyeScaleY,
    pupilOffsetX,
    pupilOffsetY,
    blushOpacity,
    blushScale,
    eyebrowOpacity,
    eyebrowOffsetY,
    eyebrowTilt,
    bodyScale,
    haloOpacity,
    haloScale,
  } = useExpressionValues(activeState, gazeStep);

  useEffect(() => {
    const target = activeState === "listening" ? Math.max(0, Math.min(1, audioLevel)) : 0;
    audioPulse.value = withTiming(target, { duration: 110 });
  }, [activeState, audioLevel, audioPulse]);

  const tapBounce = useSharedValue(1);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) {
        clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  const handleTapReaction = useCallback(() => {
    touchStore();
    if (Platform.OS !== "web") {
      Vibration.vibrate(10);
    }
    tapBounce.value = withSequence(
      withTiming(0.92, { duration: 75 }),
      withSpring(1.08, { damping: 10, stiffness: 240 }),
      withSpring(1, { damping: 12, stiffness: 180 }),
    );

    if (reactionTimerRef.current) {
      clearTimeout(reactionTimerRef.current);
    }

    setGazeStep((prev) => prev + 1);
    const nextReaction: MascotState =
      baseState === "sleeping"
        ? "surprised"
        : MASCOT_EXPRESSIONS[baseState].eyeMode !== "open"
          ? "curious"
          : baseState;
    setReactionState(nextReaction);
    reactionTimerRef.current = setTimeout(() => {
      setReactionState(null);
    }, 1600);

    onPress?.();
  }, [baseState, onPress, tapBounce, touchStore]);

  const tapGesture = Gesture.Tap()
    .enabled(interactive)
    .runOnJS(true)
    .onEnd(() => {
      handleTapReaction();
    });

  const animatedContainerStyle = useAnimatedStyle(() => {
    const breathStretch = (breath.value - 0.5) * 0.035;
    const pulseBoost = audioPulse.value * 0.04;
    const scaleX = (bodyScale.value - breathStretch * 0.5 + pulseBoost) * tapBounce.value;
    const scaleY = (bodyScale.value + breathStretch + pulseBoost) * tapBounce.value;

    return {
      transform: [{ translateX: shakeX.value }, { scaleX }, { scaleY }],
    };
  });

  return (
    <GestureDetector gesture={tapGesture}>
      <Animated.View
        style={[{ width: size, height: size }, animatedContainerStyle]}
        accessibilityRole={interactive ? "button" : "image"}
        accessibilityLabel={`Nemo mascot (${activeState})`}
      >
        <Svg
          width={size}
          height={size}
          viewBox={`-18 -18 ${MASCOT_VIEWBOX_SIZE + 36} ${MASCOT_VIEWBOX_SIZE + 36}`}
        >
          <Body
            haloOpacity={haloOpacity}
            haloScale={haloScale}
            breath={breath}
            audioPulse={audioPulse}
          />
          <Highlight />
          <Blush blushOpacity={blushOpacity} blushScale={blushScale} />
          <Eyebrows
            eyebrowOpacity={eyebrowOpacity}
            eyebrowOffsetY={eyebrowOffsetY}
            eyebrowTilt={eyebrowTilt}
          />
          <Eyes
            eyeMode={expressionConfig.eyeMode}
            eyeScaleX={eyeScaleX}
            eyeScaleY={eyeScaleY}
            blinkScaleY={blinkScaleY}
            pupilOffsetX={pupilOffsetX}
            pupilOffsetY={pupilOffsetY}
          />
          <ReactionSymbol
            symbol={expressionConfig.reactionSymbol}
            isError={activeState === "error"}
          />
        </Svg>
      </Animated.View>
    </GestureDetector>
  );
}

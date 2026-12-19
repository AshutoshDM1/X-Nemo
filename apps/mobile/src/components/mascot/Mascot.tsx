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
import { useSpeakingAnimation } from "./animations/speaking";
import { Blush } from "./layers/Blush";
import { Body } from "./layers/Body";
import { Eyebrows } from "./layers/Eyebrows";
import { Eyes } from "./layers/Eyes";
import { Highlight } from "./layers/Highlight";
import { Mouth } from "./layers/Mouth";
import { MASCOT_EXPRESSIONS, MASCOT_VIEWBOX_SIZE } from "./mascot.config";
import { useMascotStore } from "./mascot.store";
import type { MascotProps, MascotState } from "./mascot.types";

export function Mascot({
  size = 180,
  state: propState,
  audioLevel: propAudioLevel,
  interactive = true,
  onPress,
}: MascotProps) {
  const storeState = useMascotStore((s) => s.state);
  const storeAudioLevel = useMascotStore((s) => s.audioLevel);
  const touchStore = useMascotStore((s) => s.touch);

  const [reactionState, setReactionState] = useState<MascotState | null>(null);
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const baseState = propState ?? storeState;
  const activeState = reactionState ?? baseState;
  const audioLevel = propAudioLevel ?? storeAudioLevel;

  const expressionConfig = MASCOT_EXPRESSIONS[activeState];
  const blinkEnabled = expressionConfig.eyeMode === "open" || expressionConfig.eyeMode === "sad";

  const { breath, floatY, shakeX } = useIdleMotion(activeState);
  const blinkScaleY = useBlinkAnimation(blinkEnabled);
  const mouthOpenness = useSpeakingAnimation(activeState, audioLevel);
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
  } = useExpressionValues(activeState);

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

    const nextReaction: MascotState = baseState === "sleeping" ? "surprised" : "happy";
    setReactionState(nextReaction);
    reactionTimerRef.current = setTimeout(() => {
      setReactionState(null);
    }, 1100);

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
    const scaleX = (bodyScale.value - breathStretch * 0.5) * tapBounce.value;
    const scaleY = (bodyScale.value + breathStretch) * tapBounce.value;
    const translateY = (floatY.value - 0.5) * -6;

    return {
      transform: [{ translateX: shakeX.value }, { translateY }, { scaleX }, { scaleY }],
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
          viewBox={`0 0 ${MASCOT_VIEWBOX_SIZE} ${MASCOT_VIEWBOX_SIZE}`}
        >
          <Body haloOpacity={haloOpacity} haloScale={haloScale} breath={breath} />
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
          <Mouth mouthMode={expressionConfig.mouthMode} mouthOpenness={mouthOpenness} />
        </Svg>
      </Animated.View>
    </GestureDetector>
  );
}

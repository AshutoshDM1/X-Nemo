import { useEffect } from "react";
import { useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { MASCOT_EXPRESSIONS } from "../mascot.config";
import type { MascotState } from "../mascot.types";

const SPRING_CONFIG = {
  damping: 14,
  stiffness: 160,
  mass: 0.9,
};

export function useExpressionValues(state: MascotState) {
  const initial = MASCOT_EXPRESSIONS[state];

  const eyeScaleX = useSharedValue(initial.eyeScaleX);
  const eyeScaleY = useSharedValue(initial.eyeScaleY);
  const pupilOffsetX = useSharedValue(initial.pupilOffsetX);
  const pupilOffsetY = useSharedValue(initial.pupilOffsetY);
  const blushOpacity = useSharedValue(initial.blushOpacity);
  const blushScale = useSharedValue(initial.blushScale);
  const eyebrowOpacity = useSharedValue(initial.eyebrowOpacity);
  const eyebrowOffsetY = useSharedValue(initial.eyebrowOffsetY);
  const eyebrowTilt = useSharedValue(initial.eyebrowTilt);
  const bodyScale = useSharedValue(initial.bodyScale);
  const haloOpacity = useSharedValue(initial.haloOpacity);
  const haloScale = useSharedValue(initial.haloScale);

  useEffect(() => {
    const target = MASCOT_EXPRESSIONS[state];

    eyeScaleX.value = withSpring(target.eyeScaleX, SPRING_CONFIG);
    eyeScaleY.value = withSpring(target.eyeScaleY, SPRING_CONFIG);
    pupilOffsetX.value = withSpring(target.pupilOffsetX, SPRING_CONFIG);
    pupilOffsetY.value = withSpring(target.pupilOffsetY, SPRING_CONFIG);
    blushOpacity.value = withTiming(target.blushOpacity, { duration: 220 });
    blushScale.value = withSpring(target.blushScale, SPRING_CONFIG);
    eyebrowOpacity.value = withTiming(target.eyebrowOpacity, { duration: 180 });
    eyebrowOffsetY.value = withSpring(target.eyebrowOffsetY, SPRING_CONFIG);
    eyebrowTilt.value = withSpring(target.eyebrowTilt, SPRING_CONFIG);
    bodyScale.value = withSpring(target.bodyScale, SPRING_CONFIG);
    haloOpacity.value = withTiming(target.haloOpacity, { duration: 260 });
    haloScale.value = withSpring(target.haloScale, SPRING_CONFIG);
  }, [
    blushOpacity,
    blushScale,
    bodyScale,
    eyeScaleX,
    eyeScaleY,
    eyebrowOffsetY,
    eyebrowOpacity,
    eyebrowTilt,
    haloOpacity,
    haloScale,
    pupilOffsetX,
    pupilOffsetY,
    state,
  ]);

  return {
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
  };
}

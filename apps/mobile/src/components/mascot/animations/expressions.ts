import { useEffect } from "react";
import { useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { MASCOT_EXPRESSIONS } from "../mascot.config";
import type { MascotState } from "../mascot.types";

const SPRING_CONFIG = {
  damping: 14,
  stiffness: 160,
  mass: 0.9,
};

const GAZE_SPRING_CONFIG = {
  damping: 16,
  stiffness: 130,
  mass: 0.8,
};

// 8-direction compass gaze targets + center so Nemo naturally looks up, down, left, right & corners
const EIGHT_WAY_GAZE_TARGETS: readonly { x: number; y: number }[] = [
  { x: 0, y: 0 }, // center
  { x: 6, y: 0 }, // right
  { x: 4.5, y: -4.5 }, // up-right
  { x: 0, y: -6 }, // up
  { x: -4.5, y: -4.5 }, // up-left
  { x: -6, y: 0 }, // left
  { x: -4.5, y: 4.5 }, // down-left
  { x: 0, y: 5.5 }, // down
  { x: 4.5, y: 4.5 }, // down-right
];

export function useExpressionValues(state: MascotState, gazeStep = 0) {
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

    if (target.eyeMode !== "open") {
      return;
    }

    const gaze = EIGHT_WAY_GAZE_TARGETS[gazeStep % EIGHT_WAY_GAZE_TARGETS.length];
    pupilOffsetX.value = withSpring(target.pupilOffsetX * 0.35 + gaze.x, GAZE_SPRING_CONFIG);
    pupilOffsetY.value = withSpring(target.pupilOffsetY * 0.35 + gaze.y, GAZE_SPRING_CONFIG);

    let step = gazeStep;
    const interval = setInterval(() => {
      step = (step + 1) % EIGHT_WAY_GAZE_TARGETS.length;
      const nextGaze = EIGHT_WAY_GAZE_TARGETS[step];
      pupilOffsetX.value = withSpring(target.pupilOffsetX * 0.35 + nextGaze.x, GAZE_SPRING_CONFIG);
      pupilOffsetY.value = withSpring(target.pupilOffsetY * 0.35 + nextGaze.y, GAZE_SPRING_CONFIG);
    }, 1800);

    return () => clearInterval(interval);
  }, [
    blushOpacity,
    blushScale,
    bodyScale,
    eyeScaleX,
    eyeScaleY,
    eyebrowOffsetY,
    eyebrowOpacity,
    eyebrowTilt,
    gazeStep,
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

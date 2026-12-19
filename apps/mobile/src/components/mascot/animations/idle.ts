import { useEffect } from "react";
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import type { MascotState } from "../mascot.types";

export function useIdleMotion(state: MascotState) {
  const breath = useSharedValue(0);
  const floatY = useSharedValue(0);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(breath);
    cancelAnimation(floatY);
    cancelAnimation(shakeX);

    if (state === "error") {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(0, { duration: 70 }),
      );
      breath.value = withTiming(0, { duration: 250 });
      floatY.value = withTiming(0, { duration: 250 });
      return;
    }

    shakeX.value = withTiming(0, { duration: 150 });

    const breathDuration =
      state === "sleeping"
        ? 2600
        : state === "working" || state === "thinking"
          ? 900
          : state === "happy"
            ? 550
            : 1800;

    breath.value = withRepeat(
      withSequence(
        withTiming(1, { duration: breathDuration, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: breathDuration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    const floatDuration = state === "happy" ? 480 : state === "sleeping" ? 2800 : 2100;
    floatY.value = withRepeat(
      withSequence(
        withTiming(1, { duration: floatDuration, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: floatDuration, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    return () => {
      cancelAnimation(breath);
      cancelAnimation(floatY);
      cancelAnimation(shakeX);
    };
  }, [breath, floatY, shakeX, state]);

  return { breath, floatY, shakeX };
}

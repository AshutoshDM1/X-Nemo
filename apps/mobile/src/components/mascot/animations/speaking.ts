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

export function useSpeakingAnimation(state: MascotState, audioLevel?: number) {
  const mouthOpenness = useSharedValue(0);

  useEffect(() => {
    if (state !== "speaking") {
      cancelAnimation(mouthOpenness);
      mouthOpenness.value = withTiming(0, { duration: 140 });
      return;
    }

    if (typeof audioLevel === "number") {
      cancelAnimation(mouthOpenness);
      mouthOpenness.value = withTiming(Math.max(0.15, Math.min(1, audioLevel)), {
        duration: 70,
        easing: Easing.out(Easing.quad),
      });
      return;
    }

    mouthOpenness.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 140, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.3, { duration: 110, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.8, { duration: 130, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 120, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    return () => {
      cancelAnimation(mouthOpenness);
    };
  }, [audioLevel, mouthOpenness, state]);

  return mouthOpenness;
}

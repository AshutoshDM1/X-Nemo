import { useEffect } from "react";
import {
  cancelAnimation,
  Easing,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

export function useBlinkAnimation(enabled: boolean) {
  const blinkScaleY = useSharedValue(1);

  useEffect(() => {
    if (!enabled) {
      cancelAnimation(blinkScaleY);
      blinkScaleY.value = withTiming(1, { duration: 150 });
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let isMounted = true;

    const scheduleNextBlink = () => {
      const delay = 2500 + Math.random() * 3000;
      timeoutId = setTimeout(() => {
        if (!isMounted) return;
        blinkScaleY.value = withSequence(
          withTiming(0.08, { duration: 75, easing: Easing.in(Easing.quad) }),
          withTiming(1, { duration: 110, easing: Easing.out(Easing.quad) }),
        );
        scheduleNextBlink();
      }, delay);
    };

    scheduleNextBlink();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      cancelAnimation(blinkScaleY);
    };
  }, [blinkScaleY, enabled]);

  return blinkScaleY;
}

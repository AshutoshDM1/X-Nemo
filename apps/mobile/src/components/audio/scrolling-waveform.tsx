import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

type ScrollingWaveformProps = {
  /** Normalized live microphone volume between 0 and 1. */
  audioLevel: number;
  /** Whether new samples should scroll right-to-left. */
  active: boolean;
  barCount?: number;
  height?: number;
  barWidth?: number;
  barGap?: number;
  activeColor?: string;
  idleColor?: string;
  sampleIntervalMs?: number;
};

const MIN_DOT_HEIGHT = 2.5;
const SPEECH_FLOOR = 0.08;

/**
 * ChatGPT-style right-to-left scrolling live waveform driven by microphone volume.
 * Quiet moments appear as tiny center dots; speech pushes taller bars from the right.
 */
export function ScrollingWaveform({
  audioLevel,
  active,
  barCount = 38,
  height = 28,
  barWidth = 2.5,
  barGap = 3,
  activeColor = "#111827",
  idleColor = "#9CA3AF",
  sampleIntervalMs = 75,
}: ScrollingWaveformProps) {
  const [samples, setSamples] = useState<number[]>(() => Array<number>(barCount).fill(0));
  const audioLevelRef = useRef(audioLevel);

  useEffect(() => {
    audioLevelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const timer = setInterval(() => {
      const raw = Math.max(0, Math.min(1, audioLevelRef.current));
      // Keep quiet silence flat as dots; amplify active speech slightly for clear visual peaks.
      const next =
        raw < SPEECH_FLOOR
          ? 0
          : Math.min(1, Math.pow((raw - SPEECH_FLOOR) / (1 - SPEECH_FLOOR), 0.78));
      setSamples((prev) => {
        const sliced = prev.length >= barCount ? prev.slice(prev.length - barCount + 1) : prev;
        return [...sliced, next];
      });
    }, sampleIntervalMs);

    return () => clearInterval(timer);
  }, [active, barCount, sampleIntervalMs]);

  const fadeEdgeCount = Math.min(8, Math.floor(barCount * 0.22));

  return (
    <View
      style={{ height, gap: barGap }}
      className="flex-row items-center justify-end overflow-hidden"
    >
      {samples.map((level, index) => {
        const isSpeaking = level > 0;
        const barHeight = isSpeaking
          ? Math.max(
              MIN_DOT_HEIGHT + 2,
              Math.round(MIN_DOT_HEIGHT + level * (height - MIN_DOT_HEIGHT)),
            )
          : MIN_DOT_HEIGHT;
        const fadeOpacity =
          index < fadeEdgeCount ? Math.max(0.18, (index + 1) / (fadeEdgeCount + 1)) : 1;

        return (
          <View
            key={index}
            style={{
              width: barWidth,
              height: barHeight,
              borderRadius: barWidth,
              backgroundColor: isSpeaking ? activeColor : idleColor,
              opacity: isSpeaking ? fadeOpacity : fadeOpacity * 0.75,
            }}
          />
        );
      })}
    </View>
  );
}

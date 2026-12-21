import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Vibration } from "react-native";
import { transcribeVoiceAudio } from "../api/ai-chat";

function normalizeMeteringDb(db: number | undefined): number {
  if (typeof db !== "number" || !Number.isFinite(db)) return 0;
  return Math.max(0, Math.min(1, (db + 60) / 55));
}

export function useVoiceRecorder() {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 75);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const audioLevel = useMemo(
    () => (isRecording ? normalizeMeteringDb(recorderState.metering) : 0),
    [isRecording, recorderState.metering],
  );

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    if (isRecording || isTranscribing) return false;
    setError(null);

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError("Microphone permission is required for voice input.");
        return false;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();

      if (Platform.OS !== "web") {
        Vibration.vibrate(12);
      }

      setDurationSec(0);
      setIsRecording(true);
      clearTimer();
      timerRef.current = setInterval(() => {
        setDurationSec((prev) => prev + 1);
      }, 1000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start voice recording.");
      setIsRecording(false);
      clearTimer();
      return false;
    }
  }, [clearTimer, isRecording, isTranscribing, recorder]);

  const cancelRecording = useCallback(async () => {
    clearTimer();
    setIsRecording(false);
    setDurationSec(0);
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch {
      // Ignore cleanup errors when cancelling
    }
  }, [clearTimer, recorder]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    if (!isRecording) return null;
    clearTimer();
    setIsRecording(false);
    setIsTranscribing(true);
    setError(null);

    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });

      const uri = recorder.uri;
      if (!uri) {
        throw new Error("No audio recording was captured.");
      }

      const result = await transcribeVoiceAudio(uri);
      const transcribed = result.text.trim();
      if (!transcribed) {
        setError("Didn't catch anything. Please try speaking again.");
        return null;
      }
      return transcribed;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not transcribe voice recording.");
      return null;
    } finally {
      setIsTranscribing(false);
      setDurationSec(0);
    }
  }, [clearTimer, isRecording, recorder]);

  return {
    isRecording,
    isTranscribing,
    durationSec,
    audioLevel,
    voiceError: error,
    clearVoiceError: () => setError(null),
    startRecording,
    cancelRecording,
    stopAndTranscribe,
  };
}

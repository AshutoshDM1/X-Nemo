import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { transcribeVoiceAudio } from "@/modules/dashboard/api/ai-chat";

export type HandsFreeVoiceStatus =
  | "idle"
  | "listening"
  | "speech_detected"
  | "processing"
  | "paused"
  | "error";

type UseHandsFreeVoiceOptions = {
  enabled: boolean;
  onTranscript: (text: string) => Promise<void>;
};

const SPEECH_THRESHOLD_DB = -38;

function normalizeMeteringDb(db: number | undefined): number {
  if (typeof db !== "number" || !Number.isFinite(db)) return 0;
  // Map typical -60 dB .. -5 dB range to 0 .. 1
  return Math.max(0, Math.min(1, (db + 60) / 55));
}

export function useHandsFreeVoice({ enabled, onTranscript }: UseHandsFreeVoiceOptions) {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 120);

  const [status, setStatus] = useState<HandsFreeVoiceStatus>("idle");
  const [isPaused, setIsPaused] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const isProcessingRef = useRef(false);
  const isRecordingRef = useRef(false);
  const isStartingRef = useRef(false);
  const isMountedRef = useRef(true);
  const speechStartedAtRef = useRef<number | null>(null);
  const lastSpeechAtRef = useRef<number | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const enabledRef = useRef(enabled);
  const isPausedRef = useRef(isPaused);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const hasMetering =
    Platform.OS !== "web" ||
    (typeof recorderState.metering === "number" && Number.isFinite(recorderState.metering));

  const stopRecorderSilently = useCallback(async () => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
    } catch {
      // Ignore cleanup errors
    }
  }, [recorder]);

  const startListening = useCallback(async () => {
    if (
      !isMountedRef.current ||
      isRecordingRef.current ||
      isStartingRef.current ||
      isProcessingRef.current
    ) {
      return;
    }

    isStartingRef.current = true;
    setError(null);
    speechStartedAtRef.current = null;
    lastSpeechAtRef.current = null;

    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setStatus("error");
        setError("Microphone permission is needed for hands-free voice onboarding.");
        return;
      }

      if (
        !isMountedRef.current ||
        isProcessingRef.current ||
        !enabledRef.current ||
        isPausedRef.current
      ) {
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      if (
        !isMountedRef.current ||
        isProcessingRef.current ||
        !enabledRef.current ||
        isPausedRef.current
      ) {
        return;
      }

      if (recorder.isRecording) {
        await recorder.stop().catch(() => {});
      }

      try {
        await recorder.prepareToRecordAsync();
      } catch (prepareErr) {
        const msg = prepareErr instanceof Error ? prepareErr.message : "";
        if (msg.toLowerCase().includes("already been prepared")) {
          await recorder.stop().catch(() => {});
          await recorder.prepareToRecordAsync();
        } else {
          throw prepareErr;
        }
      }

      if (
        !isMountedRef.current ||
        isProcessingRef.current ||
        !enabledRef.current ||
        isPausedRef.current
      ) {
        await recorder.stop().catch(() => {});
        return;
      }

      recorder.record();
      isRecordingRef.current = true;
      setStatus("listening");
    } catch (err) {
      isRecordingRef.current = false;
      if (isMountedRef.current) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Unable to start microphone.");
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [recorder]);

  const processCurrentChunk = useCallback(async () => {
    if (!isRecordingRef.current || isProcessingRef.current) return;

    isProcessingRef.current = true;
    isRecordingRef.current = false;
    speechStartedAtRef.current = null;
    lastSpeechAtRef.current = null;
    setAudioLevel(0);
    setStatus("processing");

    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });

      const uri = recorder.uri;
      if (uri) {
        const result = await transcribeVoiceAudio(uri);
        const text = result.text.trim();
        if (text.length > 0 && isMountedRef.current) {
          await onTranscriptRef.current(text);
        }
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : "Could not process voice input.");
      }
    } finally {
      isProcessingRef.current = false;
      if (isMountedRef.current && enabledRef.current && !isPausedRef.current) {
        void startListening();
      } else if (isMountedRef.current && isPausedRef.current) {
        setStatus("paused");
      } else if (isMountedRef.current) {
        setStatus("idle");
      }
    }
  }, [recorder, startListening]);

  // Auto-open mic when enabled and not paused
  useEffect(() => {
    if (!enabled) {
      void stopRecorderSilently().then(() => {
        if (isMountedRef.current) {
          setAudioLevel(0);
          setStatus("idle");
        }
      });
      return;
    }

    if (isPaused) {
      void stopRecorderSilently().then(() => {
        if (isMountedRef.current) {
          setAudioLevel(0);
          setStatus("paused");
        }
      });
      return;
    }

    const timer = setTimeout(() => {
      void startListening();
    }, 0);
    return () => clearTimeout(timer);
  }, [enabled, isPaused, startListening, stopRecorderSilently]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      void stopRecorderSilently();
    };
  }, [stopRecorderSilently]);

  // Update live audio metering & speech indicator without auto-submitting
  useEffect(() => {
    if (!enabled || isPaused || !isRecordingRef.current || isProcessingRef.current) {
      return;
    }

    const metering = recorderState.metering;
    if (typeof metering !== "number" || !Number.isFinite(metering)) {
      return;
    }

    const normalized = normalizeMeteringDb(metering);
    const frameTimer = setTimeout(() => {
      if (!isMountedRef.current) return;
      setAudioLevel(normalized);

      if (metering > SPEECH_THRESHOLD_DB && status !== "speech_detected") {
        setStatus("speech_detected");
      }
    }, 0);

    return () => clearTimeout(frameTimer);
  }, [enabled, isPaused, recorderState.metering, status]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const pauseMic = useCallback(() => {
    setIsPaused(true);
  }, []);

  const retryListening = useCallback(() => {
    setError(null);
    setIsPaused(false);
    void startListening();
  }, [startListening]);

  return {
    status,
    isPaused,
    audioLevel,
    hasMetering,
    voiceError: error,
    togglePause,
    pauseMic,
    retryListening,
    submitCurrentChunk: processCurrentChunk,
  };
}

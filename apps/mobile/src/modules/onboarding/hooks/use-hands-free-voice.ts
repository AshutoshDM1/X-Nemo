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
const SILENCE_HANGOVER_MS = 1400;
const MIN_SPEECH_DURATION_MS = 450;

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
  const isMountedRef = useRef(true);
  const speechStartedAtRef = useRef<number | null>(null);
  const lastSpeechAtRef = useRef<number | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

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
    if (!isMountedRef.current || isRecordingRef.current || isProcessingRef.current) {
      return;
    }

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

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      isRecordingRef.current = true;
      if (isMountedRef.current) {
        setStatus("listening");
      }
    } catch (err) {
      isRecordingRef.current = false;
      if (isMountedRef.current) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Unable to start microphone.");
      }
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
      if (isMountedRef.current && enabled && !isPaused) {
        void startListening();
      } else if (isMountedRef.current && isPaused) {
        setStatus("paused");
      } else if (isMountedRef.current) {
        setStatus("idle");
      }
    }
  }, [enabled, isPaused, recorder, startListening]);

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

  // VAD / silence detection via recorderState.metering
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

      const now = Date.now();
      if (metering > SPEECH_THRESHOLD_DB) {
        if (!speechStartedAtRef.current) {
          speechStartedAtRef.current = now;
        }
        lastSpeechAtRef.current = now;
        if (status !== "speech_detected") {
          setStatus("speech_detected");
        }
        return;
      }

      if (speechStartedAtRef.current && lastSpeechAtRef.current) {
        const speechDuration = lastSpeechAtRef.current - speechStartedAtRef.current;
        const silenceDuration = now - lastSpeechAtRef.current;
        if (speechDuration >= MIN_SPEECH_DURATION_MS && silenceDuration >= SILENCE_HANGOVER_MS) {
          void processCurrentChunk();
        }
      }
    }, 0);

    return () => clearTimeout(frameTimer);
  }, [enabled, isPaused, processCurrentChunk, recorderState.metering, status]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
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
    retryListening,
    submitCurrentChunk: processCurrentChunk,
  };
}

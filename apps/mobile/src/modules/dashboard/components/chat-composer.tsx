import { Button, Spinner, Surface } from "heroui-native";
import { useEffect } from "react";
import { Text, TextInput, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Check, Xmark } from "reicon-react-native";
import { MicIcon, PlusIcon, SendArrowIcon, StopSquareIcon, WaveformIcon } from "./dashboard-icons";

type ChatComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming?: boolean;
  isRecording?: boolean;
  isTranscribing?: boolean;
  recordingSeconds?: number;
  onAttachPress: () => void;
  onMicPress: () => void;
  onVoiceModePress?: () => void;
  onCancelRecording?: () => void;
  onConfirmRecording?: () => void;
};

const WAVEFORM_BARS = [
  { id: "b1", delay: 0, minHeight: 8, maxHeight: 20, duration: 340 },
  { id: "b2", delay: 80, minHeight: 10, maxHeight: 26, duration: 290 },
  { id: "b3", delay: 160, minHeight: 7, maxHeight: 18, duration: 380 },
  { id: "b4", delay: 40, minHeight: 12, maxHeight: 28, duration: 310 },
  { id: "b5", delay: 120, minHeight: 8, maxHeight: 22, duration: 360 },
  { id: "b6", delay: 200, minHeight: 10, maxHeight: 24, duration: 300 },
  { id: "b7", delay: 60, minHeight: 6, maxHeight: 16, duration: 350 },
] as const;

function AnimatedWaveBar({
  delay,
  minHeight,
  maxHeight,
  duration,
}: {
  delay: number;
  minHeight: number;
  maxHeight: number;
  duration: number;
}) {
  const height = useSharedValue(minHeight);

  useEffect(() => {
    height.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(maxHeight, { duration, easing: Easing.inOut(Easing.ease) }),
          withTiming(minHeight, { duration, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
  }, [delay, duration, height, maxHeight, minHeight]);

  const style = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return <Animated.View style={style} className="w-[3px] rounded-full bg-[#111827]" />;
}

function PulsingRecordingDot() {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.25, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 550, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={style} className="h-2.5 w-2.5 rounded-full bg-[#EB3B3B]" />;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onStop,
  isStreaming = false,
  isRecording = false,
  isTranscribing = false,
  recordingSeconds = 0,
  onAttachPress,
  onMicPress,
  onVoiceModePress,
  onCancelRecording,
  onConfirmRecording,
}: ChatComposerProps) {
  const hasText = value.trim().length > 0;

  const handleActionPress = () => {
    if (isStreaming) {
      onStop?.();
      return;
    }
    if (hasText) {
      onSend();
      return;
    }
    if (onVoiceModePress) {
      onVoiceModePress();
      return;
    }
    onMicPress();
  };

  if (isRecording) {
    return (
      <View className="px-4 pt-2 pb-3">
        <Surface
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] p-0 shadow-none"
        >
          <View className="h-[54px] flex-row items-center justify-between gap-3 pr-1.5 pl-2">
            <Button
              isIconOnly
              variant="secondary"
              size="sm"
              onPress={onCancelRecording}
              accessibilityLabel="Cancel voice recording"
              className="h-9 w-9 rounded-full bg-white"
            >
              <Xmark size={16} color="#111827" />
            </Button>

            <View className="flex-1 flex-row items-center justify-center gap-3">
              <View className="flex-row items-center gap-1.5">
                <PulsingRecordingDot />
                <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                  {formatDuration(recordingSeconds)}
                </Text>
              </View>

              <View className="h-7 flex-row items-center gap-[4px]">
                {WAVEFORM_BARS.map((bar) => (
                  <AnimatedWaveBar
                    key={bar.id}
                    delay={bar.delay}
                    minHeight={bar.minHeight}
                    maxHeight={bar.maxHeight}
                    duration={bar.duration}
                  />
                ))}
              </View>
            </View>

            <Button
              isIconOnly
              variant="primary"
              size="sm"
              onPress={onConfirmRecording}
              accessibilityLabel="Finish and transcribe"
              className="h-10 w-10 rounded-full bg-[#111827]"
            >
              <Check size={18} color="#FFFFFF" />
            </Button>
          </View>
        </Surface>
      </View>
    );
  }

  if (isTranscribing) {
    return (
      <View className="px-4 pt-2 pb-3">
        <Surface
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-full border-0 bg-[#F5F5F7] p-0 shadow-none"
        >
          <View className="h-[54px] flex-row items-center justify-center gap-2.5 px-4">
            <Spinner size="sm" />
            <Text className="font-sans text-[14px] font-medium text-[#374151]">
              Transcribing your voice...
            </Text>
          </View>
        </Surface>
      </View>
    );
  }

  return (
    <View className="px-4 pt-2 pb-3">
      <Surface
        variant="default"
        style={{ shadowOpacity: 0, elevation: 0 }}
        className="rounded-full border-0 bg-[#F5F5F7] p-0 shadow-none"
      >
        <View className="h-[54px] flex-row items-center gap-2 pr-1.5 pl-2">
          <Button
            isIconOnly
            variant="secondary"
            size="sm"
            onPress={onAttachPress}
            isDisabled={isStreaming}
            accessibilityLabel="Add attachment"
            className="h-9 w-9 rounded-full bg-white"
          >
            <PlusIcon size={18} color="#111827" />
          </Button>

          <TextInput
            value={value}
            onChangeText={onChangeText}
            editable={!isStreaming}
            placeholder={isStreaming ? "Nemo is working..." : "Ask me anything..."}
            placeholderTextColor="#6B7280"
            selectionColor="#BFDBFE"
            cursorColor="#2563EB"
            returnKeyType="send"
            onSubmitEditing={() => {
              if (hasText && !isStreaming) onSend();
            }}
            style={{ color: "#111827" }}
            className="min-w-0 flex-1 py-0 font-sans text-[15px] text-[#111827]"
          />

          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            onPress={onMicPress}
            isDisabled={isStreaming}
            accessibilityLabel="Voice input"
            className="h-9 w-9 rounded-full"
          >
            <MicIcon size={18} color="#111827" />
          </Button>

          <Button
            isIconOnly
            variant="primary"
            size="sm"
            onPress={handleActionPress}
            accessibilityLabel={
              isStreaming ? "Stop response" : hasText ? "Send message" : "Start voice mode"
            }
            className="h-10 w-10 rounded-full bg-[#111827]"
          >
            {isStreaming ? (
              <StopSquareIcon size={14} color="#FFFFFF" />
            ) : hasText ? (
              <SendArrowIcon size={18} color="#FFFFFF" />
            ) : (
              <WaveformIcon size={18} color="#FFFFFF" />
            )}
          </Button>
        </View>
      </Surface>
    </View>
  );
}

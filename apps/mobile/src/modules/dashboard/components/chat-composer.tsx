import { Button, Spinner, Surface } from "heroui-native";
import { Text, TextInput, View } from "react-native";
import { Xmark } from "reicon-react-native";
import { ScrollingWaveform } from "@/components/audio/scrolling-waveform";
import { TourSpotlightRing, TourTooltip } from "@/components/navigation/tour-coachmark";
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
  audioLevel?: number;
  highlightVoiceButton?: boolean;
  voiceTooltipLabel?: string;
  onAttachPress: () => void;
  onMicPress: () => void;
  onVoiceModePress?: () => void;
  onCancelRecording?: () => void;
  onConfirmRecording?: () => void;
};

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onStop,
  isStreaming = false,
  isRecording = false,
  isTranscribing = false,
  recordingSeconds: _recordingSeconds = 0,
  audioLevel = 0,
  highlightVoiceButton = false,
  voiceTooltipLabel = "Tap to start voice chat",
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
          className="rounded-full border border-[#E5E7EB] bg-[#F5F5F7] p-0 shadow-none"
        >
          <View className="h-[54px] flex-row items-center justify-between gap-2.5 pr-1.5 pl-2">
            <Button
              isIconOnly
              variant="secondary"
              size="sm"
              onPress={onCancelRecording}
              accessibilityLabel="Cancel voice recording"
              className="h-9 w-9 shrink-0 rounded-full bg-white"
            >
              <Xmark size={16} color="#111827" />
            </Button>

            <View className="min-w-0 flex-1 items-end justify-center overflow-hidden px-1">
              <ScrollingWaveform
                audioLevel={audioLevel}
                active={isRecording}
                barCount={40}
                height={28}
                barWidth={2.5}
                barGap={3}
                activeColor="#111827"
                idleColor="#9CA3AF"
              />
            </View>

            <Button
              isIconOnly
              variant="primary"
              size="sm"
              onPress={onConfirmRecording}
              accessibilityLabel="Finish and transcribe"
              className="h-10 w-10 shrink-0 rounded-full bg-[#0047FF]"
            >
              <SendArrowIcon size={18} color="#FFFFFF" />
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
      {highlightVoiceButton && !hasText && !isStreaming ? (
        <TourTooltip label={voiceTooltipLabel} align="right" arrowOffsetX={-4} />
      ) : null}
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

          <View className="relative">
            <TourSpotlightRing
              active={highlightVoiceButton && !hasText && !isStreaming}
              className="-inset-1.5 rounded-full border-2 border-[#0047FF]"
            />
            <Button
              isIconOnly
              variant="primary"
              size="sm"
              onPress={handleActionPress}
              accessibilityLabel={
                isStreaming ? "Stop response" : hasText ? "Send message" : "Start voice mode"
              }
              className={`h-10 w-10 rounded-full ${
                highlightVoiceButton && !hasText && !isStreaming ? "bg-[#0047FF]" : "bg-[#111827]"
              }`}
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
        </View>
      </Surface>
    </View>
  );
}

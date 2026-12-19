import { Button, Surface } from "heroui-native";
import { TextInput, View } from "react-native";
import { MicIcon, PlusIcon, SendArrowIcon, StopSquareIcon, WaveformIcon } from "./dashboard-icons";

type ChatComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming?: boolean;
  onAttachPress: () => void;
  onMicPress: () => void;
};

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onStop,
  isStreaming = false,
  onAttachPress,
  onMicPress,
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
    onMicPress();
  };

  return (
    <View className="px-4 pt-2 pb-3">
      <Surface
        variant="default"
        style={{ shadowOpacity: 0, elevation: 0 }}
        className="rounded-full border border-[#E5E7EB] bg-white p-0 shadow-none"
      >
        <View className="h-[54px] flex-row items-center gap-2 pr-1.5 pl-2">
          <Button
            isIconOnly
            variant="secondary"
            size="sm"
            onPress={onAttachPress}
            isDisabled={isStreaming}
            accessibilityLabel="Add attachment"
            className="h-9 w-9 rounded-full bg-[#F8FAFC]"
          >
            <PlusIcon size={18} color="#374151" />
          </Button>

          <TextInput
            value={value}
            onChangeText={onChangeText}
            editable={!isStreaming}
            placeholder="Ask me anything..."
            placeholderTextColor="#9CA3AF"
            selectionColor="#0047FF"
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
            <MicIcon size={18} color="#0047FF" />
          </Button>

          <Button
            isIconOnly
            variant="primary"
            size="sm"
            onPress={handleActionPress}
            accessibilityLabel={
              isStreaming ? "Stop response" : hasText ? "Send message" : "Start voice mode"
            }
            className="h-10 w-10 rounded-full bg-[#0047FF]"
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

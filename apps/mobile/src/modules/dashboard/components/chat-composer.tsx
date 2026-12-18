import { Pressable, TextInput, View } from "react-native";
import { MicIcon, PlusIcon, SendArrowIcon, WaveformIcon } from "./dashboard-icons";

type ChatComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onAttachPress: () => void;
  onMicPress: () => void;
};

export function ChatComposer({
  value,
  onChangeText,
  onSend,
  onAttachPress,
  onMicPress,
}: ChatComposerProps) {
  const hasText = value.trim().length > 0;

  return (
    <View className="px-4 pt-2 pb-3">
      <View className="h-[54px] flex-row items-center gap-2 rounded-full border border-[#E5E7EB] bg-white pr-1.5 pl-2 shadow-sm">
        <Pressable
          onPress={onAttachPress}
          accessibilityRole="button"
          accessibilityLabel="Add attachment"
          className="h-9 w-9 items-center justify-center rounded-full bg-[#F8FAFC] active:opacity-70"
        >
          <PlusIcon size={18} color="#374151" />
        </Pressable>

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Ask me anything..."
          placeholderTextColor="#9CA3AF"
          selectionColor="#0047FF"
          returnKeyType="send"
          onSubmitEditing={() => {
            if (hasText) onSend();
          }}
          className="flex-1 text-[15px] text-[#111827]"
        />

        <Pressable
          onPress={onMicPress}
          accessibilityRole="button"
          accessibilityLabel="Voice input"
          className="h-9 w-9 items-center justify-center rounded-full active:bg-[#F1F5F9]"
        >
          <MicIcon size={18} color="#0047FF" />
        </Pressable>

        <Pressable
          onPress={hasText ? onSend : onMicPress}
          accessibilityRole="button"
          accessibilityLabel={hasText ? "Send message" : "Start voice mode"}
          className="h-10 w-10 items-center justify-center rounded-full bg-[#0047FF] active:opacity-85"
        >
          {hasText ? (
            <SendArrowIcon size={18} color="#FFFFFF" />
          ) : (
            <WaveformIcon size={18} color="#FFFFFF" />
          )}
        </Pressable>
      </View>
    </View>
  );
}

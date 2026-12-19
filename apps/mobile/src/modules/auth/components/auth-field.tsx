import { useState } from "react";
import { Pressable, Text, TextInput, type TextInputProps, View } from "react-native";
import { EyeIcon, EyeOffIcon } from "./social-icons";

type AuthFieldProps = Omit<TextInputProps, "className"> & {
  label: string;
  rightActionLabel?: string;
  onRightActionPress?: () => void;
  isPassword?: boolean;
};

export function AuthField({
  label,
  rightActionLabel,
  onRightActionPress,
  isPassword = false,
  ...inputProps
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <Text className="font-sans text-[13px] font-semibold text-[#111827]">{label}</Text>
        {rightActionLabel && onRightActionPress ? (
          <Pressable onPress={onRightActionPress} hitSlop={8}>
            <Text className="font-sans text-[13px] font-medium text-[#0047FF]">
              {rightActionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View className="h-[50px] flex-row items-center rounded-full border border-[#E5E7EB] bg-white px-5">
        <TextInput
          {...inputProps}
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor="#9CA3AF"
          selectionColor="#0047FF"
          className="font-sans flex-1 text-[15px] text-[#111827]"
        />
        {isPassword ? (
          <Pressable
            onPress={() => setRevealed((prev) => !prev)}
            hitSlop={10}
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeIcon /> : <EyeOffIcon />}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

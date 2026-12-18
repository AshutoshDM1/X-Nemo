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
      <View className="flex-row items-center justify-between">
        <Text className="text-[13px] font-medium text-[#E5E5EA]">{label}</Text>
        {rightActionLabel && onRightActionPress ? (
          <Pressable onPress={onRightActionPress} hitSlop={8}>
            <Text className="text-[13px] font-medium text-[#8E8E93]">{rightActionLabel}</Text>
          </Pressable>
        ) : null}
      </View>

      <View className="h-[50px] flex-row items-center rounded-xl border border-[#27272A] bg-[#1C1C1E] px-4">
        <TextInput
          {...inputProps}
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor="#636366"
          selectionColor="#FFFFFF"
          className="flex-1 text-[15px] text-white"
        />
        {isPassword ? (
          <Pressable
            onPress={() => setRevealed((prev) => !prev)}
            hitSlop={10}
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeOffIcon /> : <EyeIcon />}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

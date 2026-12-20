import { Button } from "heroui-native";
import { useState } from "react";
import { Text, TextInput, type TextInputProps, View } from "react-native";
import { EyeIcon, EyeOffIcon } from "./social-icons";

type AuthFieldProps = Omit<TextInputProps, "className"> & {
  label: string;
  rightActionLabel?: string;
  onRightActionPress?: () => void;
  isPassword?: boolean;
  error?: string | null;
};

export function AuthField({
  label,
  rightActionLabel,
  onRightActionPress,
  isPassword = false,
  error,
  ...inputProps
}: AuthFieldProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between px-0.5">
        <Text className="font-sans text-[13px] font-semibold text-[#111827]">{label}</Text>
        {rightActionLabel && onRightActionPress ? (
          <Button variant="ghost" size="sm" onPress={onRightActionPress} className="h-7 px-2">
            <Button.Label className="font-sans text-[12px] font-semibold text-[#0047FF]">
              {rightActionLabel}
            </Button.Label>
          </Button>
        ) : null}
      </View>

      <View
        className={`h-12 flex-row items-center rounded-2xl border bg-white pr-1.5 pl-3.5 ${
          error ? "border-[#EF4444]" : "border-[#E5E7EB]"
        }`}
      >
        <TextInput
          {...inputProps}
          importantForAutofill="no"
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor="#9CA3AF"
          selectionColor="#BFDBFE"
          cursorColor="#2563EB"
          style={{ color: "#111827" }}
          className="min-w-0 flex-1 py-0 font-sans text-[15px] text-[#111827]"
        />
        {isPassword ? (
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            onPress={() => setRevealed((prev) => !prev)}
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            className="h-9 w-9 rounded-full"
          >
            {revealed ? <EyeIcon /> : <EyeOffIcon />}
          </Button>
        ) : null}
      </View>

      {error ? (
        <Text className="font-sans px-0.5 text-[12px] font-medium text-[#DC2626]">{error}</Text>
      ) : null}
    </View>
  );
}

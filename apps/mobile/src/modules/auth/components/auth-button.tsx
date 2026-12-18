import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type AuthButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "outline";
  icon?: ReactNode;
  disabled?: boolean;
};

export function AuthButton({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
}: AuthButtonProps) {
  const isPrimary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`h-[52px] w-full flex-row items-center justify-center gap-2.5 rounded-full px-5 active:opacity-80 ${
        isPrimary ? "bg-[#0047FF]" : "border border-[#E5E7EB] bg-white"
      } ${disabled ? "opacity-50" : ""}`}
    >
      {icon ? <View>{icon}</View> : null}
      <Text className={`text-[15px] font-semibold ${isPrimary ? "text-white" : "text-[#111827]"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

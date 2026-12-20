import { Button } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";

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
    <Button
      onPress={onPress}
      isDisabled={disabled}
      variant={isPrimary ? "primary" : "secondary"}
      size="lg"
      accessibilityLabel={label}
      className={`h-[52px] w-full rounded-full ${
        isPrimary ? "bg-[#111827]" : "border border-[#E5E7EB] bg-white"
      }`}
    >
      {icon ? <View>{icon}</View> : null}
      <Button.Label
        numberOfLines={1}
        className={`font-sans text-[15px] font-semibold ${
          isPrimary ? "text-white" : "text-[#111827]"
        }`}
      >
        {label}
      </Button.Label>
    </Button>
  );
}

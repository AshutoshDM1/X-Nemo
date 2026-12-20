import { View } from "react-native";
import { Mascot } from "@/components/mascot";

type BrandLockupProps = {
  size?: "md" | "lg";
};

export function BrandLockup({ size = "lg" }: BrandLockupProps) {
  const iconSize = size === "lg" ? 56 : 36;

  return (
    <View className="items-center justify-center">
      <Mascot size={iconSize} state="happy" interactive={false} />
    </View>
  );
}

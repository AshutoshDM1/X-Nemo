import { Image } from "expo-image";
import { Text, View } from "react-native";

const NEMO_LOGO = require("@/assets/favicon/logo-nobg.png");

type BrandLockupProps = {
  size?: "md" | "lg";
};

export function BrandLockup({ size = "lg" }: BrandLockupProps) {
  const iconSize = size === "lg" ? 44 : 38;
  const textClass =
    size === "lg"
      ? "text-[32px] font-semibold tracking-tight text-white"
      : "text-[28px] font-semibold tracking-tight text-white";

  return (
    <View className="flex-row items-center justify-center gap-3">
      <Image
        source={NEMO_LOGO}
        style={{ width: iconSize, height: iconSize }}
        contentFit="contain"
        accessibilityLabel="Nemo logo"
      />
      <Text className={textClass}>Nemo</Text>
    </View>
  );
}

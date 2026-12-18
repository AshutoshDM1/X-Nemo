import { Image } from "expo-image";
import { View } from "react-native";

const NEMO_LOGO = require("@/assets/favicon/logo-nobg.png");

type BrandLockupProps = {
  size?: "md" | "lg";
};

export function BrandLockup({ size = "lg" }: BrandLockupProps) {
  const iconSize = size === "lg" ? 42 : 36;

  return (
    <View className="items-center justify-center">
      <Image
        source={NEMO_LOGO}
        style={{ width: iconSize, height: iconSize }}
        contentFit="contain"
        tintColor="#0047FF"
        accessibilityLabel="Nemo logo"
      />
    </View>
  );
}

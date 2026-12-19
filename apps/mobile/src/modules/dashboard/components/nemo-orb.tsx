import { View } from "react-native";
import { Mascot, type MascotState } from "@/components/mascot";

type NemoOrbProps = {
  size?: number;
  state?: MascotState;
  interactive?: boolean;
};

export function NemoOrb({ size = 136, state = "idle", interactive = true }: NemoOrbProps) {
  return (
    <View className="items-center justify-center">
      <Mascot size={size} state={state} interactive={interactive} />
    </View>
  );
}

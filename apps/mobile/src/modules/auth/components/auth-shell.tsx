import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

type AuthShellProps = {
  children: ReactNode;
  showBlobs?: boolean;
};

export function AuthShell({ children, showBlobs = false }: AuthShellProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      {showBlobs ? (
        <>
          <View
            pointerEvents="none"
            className="absolute top-0 right-0 z-0"
            style={{ width: 170, height: 190 }}
          >
            <Svg width="100%" height="100%" viewBox="0 0 170 190" fill="none">
              <Path
                d="M32 0H170V172C142 170 120 154 114 128C108 102 92 84 68 74C42 63 26 36 32 0Z"
                fill="#A5D8FF"
              />
            </Svg>
          </View>

          <View
            pointerEvents="none"
            className="absolute bottom-0 left-0 z-0"
            style={{ width: 185, height: 180 }}
          >
            <Svg width="100%" height="100%" viewBox="0 0 185 180" fill="none">
              <Path
                d="M0 18C34 12 62 32 76 62C90 92 122 108 152 132C168 145 178 162 180 180H0V18Z"
                fill="#FEF08A"
              />
            </Svg>
          </View>
        </>
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="z-10 flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 px-6 pt-6 pb-8">{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

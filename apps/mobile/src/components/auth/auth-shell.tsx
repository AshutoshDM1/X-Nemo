import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CloseIcon } from "./social-icons";

type AuthShellProps = {
  children: ReactNode;
  onClose?: () => void;
};

export function AuthShell({ children, onClose }: AuthShellProps) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0A0A0B" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="h-11 flex-row items-center justify-end px-5">
          {onClose ? (
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close"
              className="h-9 w-9 items-center justify-center rounded-full active:bg-[#1C1C1E]"
            >
              <CloseIcon size={18} color="#8E8E93" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 px-6 pb-8">{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

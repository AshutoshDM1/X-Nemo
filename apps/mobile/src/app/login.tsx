import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { BrandLockup } from "@/components/auth/brand-lockup";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/");
  };

  const handleSignIn = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setFeedback("Please enter both your email and password.");
      return;
    }
    setFeedback("Ready to connect to Nemo Auth API.");
  };

  return (
    <AuthShell onClose={handleClose}>
      <View className="flex-1 justify-between pt-8">
        <View className="items-center py-6">
          <BrandLockup size="md" />
        </View>

        <View className="gap-6 pb-4">
          <View className="gap-1.5">
            <Text className="text-[22px] font-semibold tracking-tight text-white">
              Connect with Nemo
            </Text>
            <Text className="text-[14px] text-[#8E8E93]">
              Enter your email and password to verify your sign-in.
            </Text>
          </View>

          <View className="gap-4">
            <AuthField
              label="Email"
              placeholder="Enter email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setFeedback(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />

            <AuthField
              label="Password"
              placeholder="Enter password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setFeedback(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              rightActionLabel="Forgot Password?"
              onRightActionPress={() =>
                setFeedback("Password reset will be available once auth is wired.")
              }
            />
          </View>

          {feedback ? <Text className="text-[13px] text-[#A1A1AA]">{feedback}</Text> : null}

          <View className="gap-5 pt-1">
            <AuthButton label="Sign In" variant="primary" onPress={handleSignIn} />

            <View className="flex-row items-center justify-center gap-1.5">
              <Text className="text-[13px] text-[#8E8E93]">Don&apos;t have an account?</Text>
              <Pressable onPress={() => router.replace("/signup")} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-white">Sign up</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

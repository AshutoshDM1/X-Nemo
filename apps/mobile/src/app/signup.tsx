import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthField } from "@/components/auth/auth-field";
import { AuthShell } from "@/components/auth/auth-shell";
import { BrandLockup } from "@/components/auth/brand-lockup";

export default function SignUpScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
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

  const handleSignUp = () => {
    if (!name.trim() || !email.trim() || !password) {
      setFeedback("Please fill in your name, email, and password.");
      return;
    }
    if (password.length < 8) {
      setFeedback("Password must be at least 8 characters.");
      return;
    }
    setFeedback("Ready to create your Nemo account once auth is wired.");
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
              Create your Nemo account
            </Text>
            <Text className="text-[14px] text-[#8E8E93]">
              Start managing your finances with your AI companion.
            </Text>
          </View>

          <View className="gap-4">
            <AuthField
              label="Full Name"
              placeholder="Enter your name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                setFeedback(null);
              }}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
            />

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
              placeholder="Create password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setFeedback(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />
          </View>

          {feedback ? <Text className="text-[13px] text-[#A1A1AA]">{feedback}</Text> : null}

          <View className="gap-5 pt-1">
            <AuthButton label="Sign Up" variant="primary" onPress={handleSignUp} />

            <View className="flex-row items-center justify-center gap-1.5">
              <Text className="text-[13px] text-[#8E8E93]">Already have an account?</Text>
              <Pressable onPress={() => router.replace("/login")} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-white">Log in</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

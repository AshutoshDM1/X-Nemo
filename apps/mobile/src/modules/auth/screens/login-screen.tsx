import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AuthButton, AuthField, AuthShell } from "../components";
import { useAuth } from "../context/auth-context";

export function LoginScreen() {
  const router = useRouter();
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/welcome");
  };

  const handleLogIn = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithEmail({ email: trimmedEmail, password });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <View className="flex-1 justify-between pt-4">
        <View className="gap-7">
          <View className="items-center gap-2 px-2">
            <Text className="font-sans text-center text-[24px] font-bold tracking-tight text-[#111827]">
              Log In to Your Account
            </Text>
            <Text className="font-sans text-center text-[14px] leading-5 text-[#6B7280]">
              Sign in to access your financial dashboard and talk with Nemo.
            </Text>
          </View>

          <View className="gap-4">
            <AuthField
              label="Email"
              placeholder="Enter your email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />

            <AuthField
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              rightActionLabel="Forgot Password?"
              onRightActionPress={() => setError("Password reset is not configured yet.")}
            />
          </View>

          {error ? (
            <Text className="font-sans text-center text-[13px] text-[#DC2626]">{error}</Text>
          ) : null}
        </View>

        <View className="items-center gap-4 pt-6">
          <AuthButton
            label={isSubmitting ? "Logging In..." : "Log In"}
            variant="primary"
            disabled={isSubmitting}
            onPress={() => void handleLogIn()}
          />

          <Pressable onPress={handleBack} hitSlop={10} disabled={isSubmitting}>
            <Text className="font-sans text-[14px] font-semibold text-[#0047FF]">Back</Text>
          </Pressable>

          <View className="flex-row items-center justify-center gap-1 pt-1">
            <Text className="font-sans text-[13px] text-[#6B7280]">
              Don&apos;t have an account?
            </Text>
            <Pressable onPress={() => router.replace("/signup")} hitSlop={8}>
              <Text className="font-sans text-[13px] font-semibold text-[#0047FF]">Sign up</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

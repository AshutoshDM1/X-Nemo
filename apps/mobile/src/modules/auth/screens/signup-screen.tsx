import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { AuthButton, AuthField, AuthShell } from "../components";
import { useAuth } from "../context/auth-context";

export function SignUpScreen() {
  const router = useRouter();
  const { signUpWithEmail } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/welcome");
  };

  const handleSignUp = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await signUpWithEmail({ name: trimmedName, email: trimmedEmail, password });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <View className="flex-1 justify-between pt-4">
        <View className="gap-6">
          <View className="items-center gap-2 px-2">
            <Text className="font-sans text-center text-[24px] font-bold tracking-tight text-[#111827]">
              Create Your Account
            </Text>
            <Text className="font-sans text-center text-[14px] leading-5 text-[#6B7280]">
              Create your personal account now to access all the benefits Nemo has to offer.
            </Text>
          </View>

          <View className="gap-4">
            <AuthField
              label="Full Name"
              placeholder="Enter your name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError(null);
              }}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
            />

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
              placeholder="Create password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />

            <AuthField
              label="Confirm Password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                setError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />
          </View>

          {error ? (
            <Text className="font-sans text-center text-[13px] text-[#DC2626]">{error}</Text>
          ) : null}
        </View>

        <View className="items-center gap-4 pt-6">
          <AuthButton
            label={isSubmitting ? "Creating Account..." : "Next"}
            variant="primary"
            disabled={isSubmitting}
            onPress={() => void handleSignUp()}
          />

          <Pressable onPress={handleBack} hitSlop={10} disabled={isSubmitting}>
            <Text className="font-sans text-[14px] font-semibold text-[#0047FF]">Back</Text>
          </Pressable>
        </View>
      </View>
    </AuthShell>
  );
}

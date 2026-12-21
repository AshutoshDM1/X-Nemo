import { useRouter } from "expo-router";
import { Button } from "heroui-native";
import { useState } from "react";
import { Text, View } from "react-native";
import { ArrowLeft } from "reicon-react-native";
import { AuthButton, AuthField, AuthShell } from "../components";
import { useAuth } from "../context/auth-context";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignUpFieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export function SignUpScreen() {
  const router = useRouter();
  const { signUpWithEmail } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SignUpFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/welcome");
  };

  const validateFields = (): boolean => {
    const nextErrors: SignUpFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.name = "Full name is required.";
    } else if (trimmedName.length < 2) {
      nextErrors.name = "Name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validateFields()) {
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await signUpWithEmail({ name: name.trim(), email: email.trim(), password });
      // Navigation to /onboarding or /dashboard is handled centrally by RootLayoutNav
      // once the user's financial profile has loaded.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <View className="flex-1 justify-between">
        <View className="gap-5">
          {/* Top Bar */}
          <View className="flex-row items-center gap-3">
            <Button
              isIconOnly
              variant="secondary"
              size="sm"
              onPress={handleBack}
              isDisabled={isSubmitting}
              accessibilityLabel="Back"
              className="h-10 w-10 rounded-full bg-[#F3F4F6]"
            >
              <ArrowLeft size={18} color="#111827" />
            </Button>

            <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
              Create Account
            </Text>
          </View>

          <Text className="font-sans text-[14px] leading-5 text-[#6B7280]">
            Create your personal account to get started with Nemo.
          </Text>

          <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
            <AuthField
              label="Full Name"
              placeholder="Enter your name"
              value={name}
              error={fieldErrors.name}
              onChangeText={(value) => {
                setName(value);
                setFieldErrors((prev) => ({ ...prev, name: undefined }));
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
              error={fieldErrors.email}
              onChangeText={(value) => {
                setEmail(value);
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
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
              error={fieldErrors.password}
              onChangeText={(value) => {
                setPassword(value.replace(/\s+/g, ""));
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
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
              error={fieldErrors.confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value.replace(/\s+/g, ""));
                setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                setError(null);
              }}
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
            />
          </View>

          {error ? (
            <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
              <Text className="font-sans text-center text-[13px] font-medium text-[#DC2626]">
                {error}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="items-center gap-3 pt-6">
          <AuthButton
            label={isSubmitting ? "Creating Account..." : "Create Account"}
            variant="primary"
            disabled={isSubmitting}
            onPress={() => void handleSignUp()}
          />

          <View className="flex-row items-center justify-center gap-1 pt-1">
            <Text className="font-sans text-[13px] text-[#6B7280]">Already have an account?</Text>
            <Button
              variant="ghost"
              size="sm"
              onPress={() => router.replace("/login")}
              className="h-8 px-2"
            >
              <Button.Label className="font-sans text-[13px] font-semibold text-[#0047FF]">
                Log in
              </Button.Label>
            </Button>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

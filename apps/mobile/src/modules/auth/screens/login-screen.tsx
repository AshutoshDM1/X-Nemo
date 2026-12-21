import { useRouter } from "expo-router";
import { Button } from "heroui-native";
import { useState } from "react";
import { Text, View } from "react-native";
import { ArrowLeft } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { AuthButton, AuthField, AuthShell } from "../components";
import { useAuth } from "../context/auth-context";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOGIN_MASCOT_STATES: readonly MascotState[] = [
  "thinking",
  "happy",
  "listening",
  "surprised",
  "idle",
];

export function LoginScreen() {
  const router = useRouter();
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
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
    const nextErrors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogIn = async () => {
    if (!validateFields()) {
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithEmail({ email: email.trim(), password });
      // Navigation to /onboarding or /dashboard is handled centrally by RootLayoutNav
      // once the user's financial profile has loaded.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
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
              Log In
            </Text>
          </View>

          <View className="items-center py-1">
            <Mascot
              size={92}
              cycleStates={LOGIN_MASCOT_STATES}
              cycleIntervalMs={3000}
              interactive
            />
          </View>

          <Text className="font-sans text-[14px] leading-5 text-[#6B7280]">
            Sign in to access your financial dashboard and talk with Nemo.
          </Text>

          <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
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
              placeholder="Enter your password"
              value={password}
              error={fieldErrors.password}
              onChangeText={(value) => {
                setPassword(value.replace(/\s+/g, ""));
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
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
            <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
              <Text className="font-sans text-center text-[13px] font-medium text-[#DC2626]">
                {error}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="items-center gap-3 pt-6">
          <AuthButton
            label={isSubmitting ? "Logging In..." : "Log In"}
            variant="primary"
            disabled={isSubmitting}
            onPress={() => void handleLogIn()}
          />

          <View className="flex-row items-center justify-center gap-1 pt-1">
            <Text className="font-sans text-[13px] text-[#6B7280]">
              Don&apos;t have an account?
            </Text>
            <Button
              variant="ghost"
              size="sm"
              onPress={() => router.replace("/signup")}
              className="h-8 px-2"
            >
              <Button.Label className="font-sans text-[13px] font-semibold text-[#0047FF]">
                Sign up
              </Button.Label>
            </Button>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

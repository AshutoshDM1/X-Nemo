import { useRouter } from "expo-router";
import { Separator } from "heroui-native";
import { useState } from "react";
import { Platform, Text, View } from "react-native";
import {
  AuthButton,
  AuthShell,
  BrandLockup,
  GitHubIcon,
  GoogleIcon,
  MailIcon,
} from "../components";
import { useAuth } from "../context/auth-context";

export function WelcomeScreen() {
  const router = useRouter();
  const { signInWithSocial } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [isSocialPending, setIsSocialPending] = useState(false);

  const handleSocialSignIn = async (provider: "google" | "github") => {
    setNotice(null);
    setIsSocialPending(true);
    try {
      const callbackURL =
        Platform.OS === "web" && typeof window !== "undefined"
          ? `${window.location.origin}/dashboard`
          : "/dashboard";

      await signInWithSocial(provider, callbackURL);
      // On native, RootLayoutNav redirects to /onboarding or /dashboard once the
      // user's financial profile finishes loading.
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Social sign-in failed.");
    } finally {
      setIsSocialPending(false);
    }
  };

  return (
    <AuthShell showBlobs>
      <View className="flex-1 justify-between pt-6">
        <View className="items-center gap-5">
          <BrandLockup size="lg" />

          <View className="items-center gap-2 px-2">
            <Text className="font-sans text-center text-[26px] font-bold tracking-tight text-[#111827]">
              Welcome to Nemo
            </Text>
            <Text className="font-sans text-center text-[14px] leading-5 text-[#6B7280]">
              Manage your money, budgets, and savings effortlessly with Nemo.
            </Text>
          </View>
        </View>

        <View className="gap-4 py-6">
          {notice ? (
            <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
              <Text className="font-sans text-center text-[13px] font-medium text-[#DC2626]">
                {notice}
              </Text>
            </View>
          ) : null}

          <View className="gap-3 rounded-3xl bg-[#F5F5F7] p-5">
            <AuthButton
              label="Sign Up with GitHub"
              variant="outline"
              disabled={isSocialPending}
              icon={<GitHubIcon size={18} color="#111827" />}
              onPress={() => void handleSocialSignIn("github")}
            />

            <AuthButton
              label="Sign Up with Google"
              variant="outline"
              disabled={isSocialPending}
              icon={<GoogleIcon size={18} />}
              onPress={() => void handleSocialSignIn("google")}
            />

            <AuthButton
              label="Sign Up with Email"
              variant="outline"
              disabled={isSocialPending}
              icon={<MailIcon size={18} color="#0047FF" />}
              onPress={() => {
                setNotice(null);
                router.push("/signup");
              }}
            />

            <View className="my-1 flex-row items-center gap-3 px-1">
              <Separator className="flex-1 bg-[#E5E7EB]" />
              <Text className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                OR
              </Text>
              <Separator className="flex-1 bg-[#E5E7EB]" />
            </View>

            <AuthButton
              label="Log In to my Account"
              variant="primary"
              disabled={isSocialPending}
              onPress={() => {
                setNotice(null);
                router.push("/login");
              }}
            />
          </View>
        </View>

        <Text className="font-sans px-4 text-center text-[12px] leading-5 text-[#6B7280]">
          By continuing, you agree to Nemo{" "}
          <Text className="font-sans font-semibold text-[#111827]">Terms of Service</Text> and{" "}
          <Text className="font-sans font-semibold text-[#111827]">Privacy Policy</Text>.
        </Text>
      </View>
    </AuthShell>
  );
}

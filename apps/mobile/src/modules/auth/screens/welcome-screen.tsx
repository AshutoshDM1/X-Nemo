import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, Text, View } from "react-native";
import { startSocialSignIn } from "@/lib/auth-client";
import { AppleIcon, AuthButton, AuthShell, BrandLockup, GoogleIcon, MailIcon } from "../components";
import { useAuth } from "../context/auth-context";

export function WelcomeScreen() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const [isSocialPending, setIsSocialPending] = useState(false);

  const handleSocialSignIn = async (provider: "google" | "apple") => {
    setNotice(null);
    setIsSocialPending(true);
    try {
      const callbackUrl =
        Platform.OS === "web" && typeof window !== "undefined"
          ? `${window.location.origin}/dashboard`
          : Linking.createURL("/dashboard");

      const oauthUrl = await startSocialSignIn(provider, callbackUrl);

      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.assign(oauthUrl);
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(oauthUrl, callbackUrl);
      if (result.type === "success") {
        await refreshSession();
        router.replace("/dashboard");
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Social sign-in failed.");
    } finally {
      setIsSocialPending(false);
    }
  };

  return (
    <AuthShell>
      <View className="flex-1 justify-between pt-6">
        <View className="items-center gap-6">
          <BrandLockup size="lg" />

          <View className="items-center gap-2 px-2">
            <Text className="text-center text-[26px] font-bold tracking-tight text-[#111827]">
              Welcome to Nemo! 👋
            </Text>
            <Text className="text-center text-[14px] leading-5 text-[#6B7280]">
              Don&apos;t miss the opportunity to easily manage your money and savings at Nemo!
            </Text>
          </View>
        </View>

        <View className="gap-3.5 py-6">
          {notice ? (
            <Text className="pb-1 text-center text-[13px] text-[#DC2626]">{notice}</Text>
          ) : null}

          <AuthButton
            label="Sign Up with Apple"
            variant="outline"
            disabled={isSocialPending}
            icon={<AppleIcon size={18} color="#111827" />}
            onPress={() => void handleSocialSignIn("apple")}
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

          <View className="my-1 flex-row items-center gap-3 px-2">
            <View className="h-[1px] flex-1 bg-[#E5E7EB]" />
            <Text className="text-[12px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              OR
            </Text>
            <View className="h-[1px] flex-1 bg-[#E5E7EB]" />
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

        <Text className="px-4 text-center text-[12px] leading-5 text-[#6B7280]">
          By continuing, you agree to Nemo{" "}
          <Text className="font-semibold text-[#111827]">Terms of Service</Text> and{" "}
          <Text className="font-semibold text-[#111827]">Privacy Policy</Text>.
        </Text>
      </View>
    </AuthShell>
  );
}

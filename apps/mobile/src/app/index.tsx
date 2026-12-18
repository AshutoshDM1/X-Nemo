import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthShell } from "@/components/auth/auth-shell";
import { BrandLockup } from "@/components/auth/brand-lockup";
import { AppleIcon, GoogleIcon } from "@/components/auth/social-icons";

export default function AuthWelcomeScreen() {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <AuthShell>
      <View className="flex-1 justify-between">
        <View className="flex-1 items-center justify-center">
          <BrandLockup size="lg" />
        </View>

        <View className="gap-3 pb-2">
          {notice ? (
            <Text className="pb-1 text-center text-[13px] text-[#8E8E93]">{notice}</Text>
          ) : null}

          <AuthButton
            label="Continue with Apple"
            variant="primary"
            icon={<AppleIcon size={18} color="#0A0A0B" />}
            onPress={() => setNotice("Apple Sign-In will connect once auth is wired.")}
          />

          <AuthButton
            label="Continue with Google"
            variant="secondary"
            icon={<GoogleIcon size={18} />}
            onPress={() => setNotice("Google Sign-In will connect once auth is wired.")}
          />

          <AuthButton
            label="Sign up"
            variant="secondary"
            onPress={() => {
              setNotice(null);
              router.push("/signup");
            }}
          />

          <AuthButton
            label="Log in"
            variant="secondary"
            onPress={() => {
              setNotice(null);
              router.push("/login");
            }}
          />
        </View>
      </View>
    </AuthShell>
  );
}

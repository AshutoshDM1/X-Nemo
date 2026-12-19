import { useRouter } from "expo-router";
import { Avatar, Button, Card, Separator } from "heroui-native";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/modules/auth";
import { BackArrowIcon } from "@/modules/dashboard";

export function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "N";

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/dashboard");
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      router.replace("/welcome");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <View className="flex-row items-center justify-between border-b border-[#F1F5F9] px-5 py-3">
        <Button
          isIconOnly
          variant="outline"
          size="sm"
          onPress={handleBack}
          accessibilityLabel="Back to dashboard"
          className="h-10 w-10 rounded-full border-[#F1F5F9] bg-white"
        >
          <BackArrowIcon size={18} color="#111827" />
        </Button>

        <Text className="font-sans text-[17px] font-bold text-[#111827]">Profile</Text>

        <View className="h-10 w-10" />
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 20, paddingTop: 24, paddingBottom: 96 }}
      >
        <View className="items-center gap-3">
          <Avatar
            size="lg"
            alt={user?.name ?? "Nemo User"}
            className="h-20 w-20 border border-[#DBEAFE] bg-[#EFF6FF]"
          >
            {user?.image ? <Avatar.Image source={{ uri: user.image }} /> : null}
            <Avatar.Fallback>
              <Text className="font-sans text-[26px] font-bold text-[#0047FF]">{initials}</Text>
            </Avatar.Fallback>
          </Avatar>

          <View className="items-center gap-1">
            <Text className="font-sans text-[20px] font-bold text-[#111827]">
              {user?.name ?? "Nemo User"}
            </Text>
            <Text className="font-sans text-[14px] text-[#6B7280]">
              {user?.email ?? "Not signed in"}
            </Text>
          </View>
        </View>

        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="gap-3 p-4">
            <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Account
            </Text>

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">Name</Text>
              <Text className="font-sans text-[14px] font-medium text-[#111827]">
                {user?.name ?? "—"}
              </Text>
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">Email</Text>
              <Text className="font-sans text-[14px] font-medium text-[#111827]">
                {user?.email ?? "—"}
              </Text>
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">AI Companion</Text>
              <Text className="font-sans text-[14px] font-medium text-[#0047FF]">
                Nemo (GPT-4.1 mini)
              </Text>
            </View>
          </Card.Body>
        </Card>

        <View className="gap-3 pt-2">
          {user ? (
            <Button
              variant="danger-soft"
              size="lg"
              isDisabled={isLoggingOut}
              onPress={() => void handleLogout()}
              accessibilityLabel="Log Out"
              className="h-[52px] w-full rounded-full border border-[#FECACA] bg-[#FEF2F2]"
            >
              <Button.Label className="text-[15px] font-semibold text-[#DC2626]">
                {isLoggingOut ? "Logging Out..." : "Log Out"}
              </Button.Label>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              onPress={() => router.replace("/welcome")}
              accessibilityLabel="Sign In"
              className="h-[52px] w-full rounded-full bg-[#0047FF]"
            >
              <Button.Label className="text-[15px] font-semibold text-white">Sign In</Button.Label>
            </Button>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Avatar, Button, Card, Chip, Input, Separator } from "heroui-native";
import { useCallback, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/modules/auth";
import { BackArrowIcon } from "@/modules/dashboard";
import { useOnboardingStore } from "@/modules/onboarding";
import { updateCurrentUserName } from "@/modules/settings/api/user.api";

export function ProfileScreen() {
  const router = useRouter();
  const { user, signOut, refreshSession } = useAuth();
  const { profile, loadProfile } = useOnboardingStore();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void loadProfile(true);
    }, [loadProfile]),
  );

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

  const handleOpenEditName = () => {
    setNameDraft(user?.name ?? "");
    setEditNameOpen(true);
  };

  const handleSaveName = async () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setIsSavingName(true);
    try {
      await updateCurrentUserName(trimmed);
      await refreshSession();
      setEditNameOpen(false);
    } finally {
      setIsSavingName(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <View className="flex-row items-center justify-between border-b border-[#F1F5F9] bg-white px-5 py-3">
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
        contentContainerStyle={{ gap: 16, paddingTop: 20, paddingBottom: 104 }}
        showsVerticalScrollIndicator={false}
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

        {/* Account Details */}
        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="gap-3 p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Account
              </Text>
              <Pressable onPress={handleOpenEditName}>
                <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                  Edit Name
                </Text>
              </Pressable>
            </View>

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
          </Card.Body>
        </Card>

        {/* Financial Profile Summary */}
        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="gap-3 p-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Financial Profile
              </Text>
              <Pressable onPress={() => router.push("/onboarding?edit=true" as Href)}>
                <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                  Edit Profile
                </Text>
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">Employment</Text>
              <Text className="font-sans text-[14px] font-medium text-[#111827]">
                {profile?.employmentStatus || "Not set"}
              </Text>
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">Occupation</Text>
              <Text className="font-sans text-[14px] font-medium text-[#111827]">
                {profile?.occupation || "—"}
              </Text>
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[14px] text-[#6B7280]">Pay Frequency</Text>
              <Text className="font-sans text-[14px] font-medium capitalize text-[#111827]">
                {profile?.payFrequency || "monthly"}
              </Text>
            </View>

            {profile && profile.financialGoals.length > 0 ? (
              <>
                <Separator className="bg-[#F1F5F9]" />
                <View className="gap-2">
                  <Text className="font-sans text-[13px] text-[#6B7280]">Goals</Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {profile.financialGoals.map((g) => (
                      <Chip key={g} size="sm" variant="soft" className="rounded-full bg-[#EFF6FF]">
                        <Chip.Label className="font-sans text-[11px] font-medium text-[#0047FF]">
                          {g}
                        </Chip.Label>
                      </Chip>
                    ))}
                  </View>
                </View>
              </>
            ) : null}

            <View className="flex-row gap-2.5 pt-2">
              <Button
                variant="outline"
                size="md"
                onPress={() => router.push("/onboarding?edit=true" as Href)}
                className="h-10 flex-1 rounded-full border-[#E5E7EB] bg-white"
              >
                <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                  Update Answers
                </Button.Label>
              </Button>
              <Button
                variant="outline"
                size="md"
                onPress={() => router.push("/onboarding/statement" as Href)}
                className="h-10 flex-1 rounded-full border-[#DBEAFE] bg-[#EFF6FF]"
              >
                <Button.Label className="font-sans text-[12px] font-semibold text-[#0047FF]">
                  Import Statement
                </Button.Label>
              </Button>
            </View>
          </Card.Body>
        </Card>

        <View className="gap-3 pt-1">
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

      <Modal
        visible={editNameOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setEditNameOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-5">
          <View className="w-full gap-3 rounded-3xl bg-white p-5">
            <Text className="font-sans text-[17px] font-bold text-[#111827]">
              Edit Display Name
            </Text>
            <Input
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="Your name"
              className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
            />
            <View className="flex-row gap-2.5 pt-1">
              <Button
                variant="outline"
                size="md"
                onPress={() => setEditNameOpen(false)}
                className="h-11 flex-1 rounded-full border-[#E5E7EB]"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                  Cancel
                </Button.Label>
              </Button>
              <Button
                variant="primary"
                size="md"
                isDisabled={isSavingName || !nameDraft.trim()}
                onPress={() => void handleSaveName()}
                className="h-11 flex-1 rounded-full bg-[#0047FF]"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-white">
                  {isSavingName ? "Saving..." : "Save"}
                </Button.Label>
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

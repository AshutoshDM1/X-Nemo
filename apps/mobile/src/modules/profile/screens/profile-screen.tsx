import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Avatar, Button, Chip, Dialog, Input, Label, TextField } from "heroui-native";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Document,
  Download,
  Envelope,
  Logout,
  Pen,
  User,
} from "reicon-react-native";
import { useAuth } from "@/modules/auth";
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

  const payFrequencyLabel = profile?.payFrequency
    ? `${profile.payFrequency.charAt(0).toUpperCase()}${profile.payFrequency.slice(1)}`
    : "Monthly";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <View className="flex-row items-center gap-3 bg-white px-5 pt-2 pb-3">
        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={handleBack}
          accessibilityLabel="Back to dashboard"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <ArrowLeft size={18} color="#111827" />
        </Button>

        <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
          Profile
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 18, paddingTop: 8, paddingBottom: 108 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Profile Header */}
        <View className="items-center gap-3 pt-1">
          <View className="rounded-full border-2 border-[#E879F9] p-1">
            <Avatar
              size="lg"
              alt={user?.name ?? "Nemo User"}
              className="h-[88px] w-[88px] rounded-full bg-[#F3BAFF]"
            >
              {user?.image ? <Avatar.Image source={{ uri: user.image }} /> : null}
              <Avatar.Fallback>
                <Text className="font-sans text-[28px] font-bold text-[#111827]">{initials}</Text>
              </Avatar.Fallback>
            </Avatar>
          </View>

          <View className="items-center gap-1">
            <Text className="font-sans text-center text-[22px] font-bold text-[#111827]">
              {user?.name ?? "Nemo User"}
            </Text>
            <Text className="font-sans text-center text-[13px] text-[#6B7280]">
              {user?.email ?? "Not signed in"}
            </Text>

            <Button
              variant="secondary"
              size="sm"
              onPress={handleOpenEditName}
              accessibilityLabel="Edit Profile"
              className="mt-2 h-8 rounded-full bg-[#F3F4F6] px-3.5"
            >
              <Pen size={14} color="#111827" />
              <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                Edit Profile
              </Button.Label>
            </Button>
          </View>
        </View>

        {/* 2x2 Pastel Bento Grid */}
        <View className="gap-3">
          <View className="flex-row gap-3">
            <View className="flex-1 justify-between rounded-2xl bg-[#F3BAFF] px-4 py-3.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">Account</Text>
                <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/60">
                  <Check size={16} color="#111827" />
                </View>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className="font-sans mt-2 text-[17px] font-bold text-[#111827]"
              >
                {user ? "Active" : "Guest"}
              </Text>
            </View>

            <View className="flex-1 justify-between rounded-2xl bg-[#FEF09C] px-4 py-3.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  numberOfLines={1}
                  className="flex-1 font-sans text-[12px] font-medium text-[#1F2937]/80"
                >
                  Pay Frequency
                </Text>
                <View className="h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/60">
                  <Calendar size={16} color="#111827" />
                </View>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className="font-sans mt-2 text-[17px] font-bold text-[#111827]"
              >
                {payFrequencyLabel}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1 justify-between rounded-2xl bg-[#B3F7D0] px-4 py-3.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                  Employment
                </Text>
                <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/60">
                  <Briefcase size={16} color="#111827" />
                </View>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className="font-sans mt-2 text-[17px] font-bold text-[#111827]"
              >
                {profile?.employmentStatus || "Not set"}
              </Text>
            </View>

            <View className="flex-1 justify-between rounded-2xl bg-[#BFE3FF] px-4 py-3.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                  Occupation
                </Text>
                <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/60">
                  <User size={16} color="#111827" />
                </View>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className="font-sans mt-2 text-[17px] font-bold text-[#111827]"
              >
                {profile?.occupation || "—"}
              </Text>
            </View>
          </View>
        </View>

        {/* Account Details Card */}
        <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
          <Text className="font-sans text-[18px] font-bold text-[#111827]">Account Details</Text>

          <View className="flex-row items-center gap-3.5">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white">
              <Envelope size={19} color="#111827" />
            </View>
            <View className="flex-1">
              <Text className="font-sans text-[14px] font-semibold text-[#111827]">Email</Text>
              <Text className="font-sans text-[13px] text-[#6B7280]" numberOfLines={1}>
                {user?.email ?? "—"}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-3.5">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white">
              <User size={19} color="#111827" />
            </View>
            <View className="flex-1">
              <Text className="font-sans text-[14px] font-semibold text-[#111827]">Name</Text>
              <Text className="font-sans text-[13px] text-[#6B7280]" numberOfLines={1}>
                {user?.name ?? "—"}
              </Text>
            </View>
          </View>
        </View>

        {/* Financial Goals Card */}
        {profile && profile.financialGoals.length > 0 ? (
          <View className="gap-3.5 rounded-3xl bg-[#F5F5F7] p-5">
            <Text className="font-sans text-[17px] font-bold text-[#111827]">Financial Goals</Text>
            <View className="flex-row flex-wrap gap-2">
              {profile.financialGoals.map((g) => (
                <Chip key={g} size="sm" variant="soft" className="rounded-full bg-white px-3 py-1">
                  <Chip.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                    {g}
                  </Chip.Label>
                </Chip>
              ))}
            </View>
          </View>
        ) : null}

        {/* Action Pills */}
        <View className="flex-row gap-2.5">
          <Button
            variant="primary"
            size="lg"
            onPress={() => router.push("/onboarding?edit=true" as Href)}
            className="h-12 flex-1 rounded-full bg-[#111827] px-3"
          >
            <Document size={16} color="#FFFFFF" />
            <Button.Label
              numberOfLines={1}
              className="font-sans text-[12.5px] font-semibold text-white"
            >
              Update Answers
            </Button.Label>
          </Button>

          <Button
            variant="primary"
            size="lg"
            onPress={() => router.push("/onboarding/statement" as Href)}
            className="h-12 flex-1 rounded-full bg-[#111827] px-3"
          >
            <Download size={16} color="#FFFFFF" />
            <Button.Label
              numberOfLines={1}
              className="font-sans text-[12.5px] font-semibold text-white"
            >
              Import Statement
            </Button.Label>
          </Button>
        </View>

        {/* Log Out / Sign In */}
        <View className="pt-1">
          {user ? (
            <Button
              variant="danger"
              size="lg"
              isDisabled={isLoggingOut}
              onPress={() => void handleLogout()}
              accessibilityLabel="Log Out"
              className="h-[52px] w-full rounded-full bg-[#EB3B3B]"
            >
              <Logout size={18} color="#FFFFFF" />
              <Button.Label className="font-sans text-[15px] font-semibold text-white">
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
              <Button.Label className="font-sans text-[15px] font-semibold text-white">
                Sign In
              </Button.Label>
            </Button>
          )}
        </View>
      </ScrollView>

      {/* HeroUI Dialog: Edit Display Name */}
      <Dialog isOpen={editNameOpen} onOpenChange={setEditNameOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Edit Display Name
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <TextField>
                <Label className="font-sans text-[13px] font-semibold text-[#374151]">
                  Display Name
                </Label>
                <Input
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  placeholder="Your name"
                  className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px]"
                />
              </TextField>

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
                  className="h-11 flex-1 rounded-full bg-[#111827]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-white">
                    {isSavingName ? "Saving..." : "Save"}
                  </Button.Label>
                </Button>
              </View>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}

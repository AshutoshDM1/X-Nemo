import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Avatar, Button, Dialog } from "heroui-native";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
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
import { updateFinancialProfile } from "@/modules/onboarding/api/finance.api";
import { updateCurrentUserName } from "@/modules/settings/api/user.api";

const AGE_RANGE_OPTIONS = ["18-24", "25-34", "35-44", "45-54", "55+"] as const;
const EMPLOYMENT_OPTIONS = [
  "Full-time",
  "Part-time",
  "Self-employed",
  "Freelance",
  "Student",
] as const;
const PAY_FREQUENCY_OPTIONS = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Biweekly" },
  { value: "monthly", label: "Monthly" },
] as const;

export function ProfileScreen() {
  const router = useRouter();
  const { user, signOut, refreshSession } = useAuth();
  const { profile, loadProfile } = useOnboardingStore();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [occupationDraft, setOccupationDraft] = useState("");
  const [ageRangeDraft, setAgeRangeDraft] = useState<string>("");
  const [employmentDraft, setEmploymentDraft] = useState<string>("");
  const [payFrequencyDraft, setPayFrequencyDraft] = useState<string>("monthly");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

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
    setOccupationDraft(profile?.occupation ?? "");
    setAgeRangeDraft(profile?.ageRange ?? "");
    setEmploymentDraft(profile?.employmentStatus ?? "");
    setPayFrequencyDraft(profile?.payFrequency ?? "monthly");
    setEditError(null);
    setEditProfileOpen(true);
  };

  const handleSaveProfile = async () => {
    const trimmedName = nameDraft.trim();
    if (!trimmedName) return;
    setIsSavingProfile(true);
    setEditError(null);
    try {
      const tasks: Promise<unknown>[] = [];
      if (trimmedName !== (user?.name ?? "")) {
        tasks.push(updateCurrentUserName(trimmedName));
      }
      tasks.push(
        updateFinancialProfile({
          occupation: occupationDraft.trim() || undefined,
          ageRange: ageRangeDraft || undefined,
          employmentStatus: employmentDraft || undefined,
          payFrequency: payFrequencyDraft || "monthly",
        }),
      );
      await Promise.all(tasks);
      await Promise.all([refreshSession(), loadProfile(true)]);
      setEditProfileOpen(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed to save profile changes.");
    } finally {
      setIsSavingProfile(false);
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

        {/* Action Pills */}
        <View className="flex-row gap-2.5">
          <Button
            variant="primary"
            size="md"
            onPress={() => router.push("/onboarding?edit=true" as Href)}
            className="h-11 flex-1 rounded-full bg-[#111827] px-3"
          >
            <Document size={15} color="#FFFFFF" />
            <Button.Label
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              className="font-sans text-[13px] font-semibold text-white"
            >
              Update Answers
            </Button.Label>
          </Button>

          <Button
            variant="primary"
            size="md"
            onPress={() => router.push("/onboarding/statement" as Href)}
            className="h-11 flex-1 rounded-full bg-[#111827] px-3"
          >
            <Download size={15} color="#FFFFFF" />
            <Button.Label
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              className="font-sans text-[13px] font-semibold text-white"
            >
              Import Statement
            </Button.Label>
          </Button>
        </View>

        {/* Log Out / Sign In */}
        <View className="">
          {user ? (
            <Button
              variant="danger"
              size="md"
              isDisabled={isLoggingOut}
              onPress={() => void handleLogout()}
              accessibilityLabel="Log Out"
              className="h-11 w-full rounded-full bg-[#EB3B3B]"
            >
              <Logout size={16} color="#FFFFFF" />
              <Button.Label className="font-sans text-[13.5px] font-semibold text-white">
                {isLoggingOut ? "Logging Out..." : "Log Out"}
              </Button.Label>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              onPress={() => router.replace("/welcome")}
              accessibilityLabel="Sign In"
              className="h-11 w-full rounded-full bg-[#0047FF]"
            >
              <Button.Label className="font-sans text-[13.5px] font-semibold text-white">
                Sign In
              </Button.Label>
            </Button>
          )}
        </View>
      </ScrollView>

      {/* HeroUI Dialog: Edit Profile */}
      <Dialog isOpen={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 14 }}
            >
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Edit Profile
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <View className="gap-1.5">
                <Text className="font-sans text-[12.5px] font-semibold text-[#374151]">
                  Display Name
                </Text>
                <View className="h-11 justify-center rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5">
                  <TextInput
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    placeholder="Your name"
                    placeholderTextColor="#9CA3AF"
                    selectionColor="#BFDBFE"
                    cursorColor="#2563EB"
                    style={{ color: "#111827" }}
                    className="py-0 font-sans text-[14px] text-[#111827]"
                  />
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="font-sans text-[12.5px] font-semibold text-[#374151]">
                  Occupation
                </Text>
                <View className="h-11 justify-center rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5">
                  <TextInput
                    value={occupationDraft}
                    onChangeText={setOccupationDraft}
                    placeholder="e.g. Software Engineer"
                    placeholderTextColor="#9CA3AF"
                    selectionColor="#BFDBFE"
                    cursorColor="#2563EB"
                    style={{ color: "#111827" }}
                    className="py-0 font-sans text-[14px] text-[#111827]"
                  />
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="font-sans text-[12.5px] font-semibold text-[#374151]">
                  Employment Status
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {EMPLOYMENT_OPTIONS.map((opt) => {
                    const active = employmentDraft === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setEmploymentDraft(opt)}
                        className={`rounded-full px-3 py-1.5 ${
                          active ? "bg-[#111827]" : "bg-[#F3F4F6]"
                        }`}
                      >
                        <Text
                          className={`font-sans text-[12px] font-semibold ${
                            active ? "text-white" : "text-[#374151]"
                          }`}
                        >
                          {opt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="font-sans text-[12.5px] font-semibold text-[#374151]">
                  Age Range
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {AGE_RANGE_OPTIONS.map((opt) => {
                    const active = ageRangeDraft === opt;
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => setAgeRangeDraft(opt)}
                        className={`rounded-full px-3 py-1.5 ${
                          active ? "bg-[#111827]" : "bg-[#F3F4F6]"
                        }`}
                      >
                        <Text
                          className={`font-sans text-[12px] font-semibold ${
                            active ? "text-white" : "text-[#374151]"
                          }`}
                        >
                          {opt}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="font-sans text-[12.5px] font-semibold text-[#374151]">
                  Pay Frequency
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {PAY_FREQUENCY_OPTIONS.map((opt) => {
                    const active = payFrequencyDraft === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => setPayFrequencyDraft(opt.value)}
                        className={`rounded-full px-3 py-1.5 ${
                          active ? "bg-[#111827]" : "bg-[#F3F4F6]"
                        }`}
                      >
                        <Text
                          className={`font-sans text-[12px] font-semibold ${
                            active ? "text-white" : "text-[#374151]"
                          }`}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {editError ? (
                <Text className="font-sans text-[12px] font-medium text-[#DC2626]">
                  {editError}
                </Text>
              ) : null}

              <View className="flex-row gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  onPress={() => setEditProfileOpen(false)}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Cancel
                  </Button.Label>
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  isDisabled={isSavingProfile || !nameDraft.trim()}
                  onPress={() => void handleSaveProfile()}
                  className="h-11 flex-1 rounded-full bg-[#111827]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-white">
                    {isSavingProfile ? "Saving..." : "Save"}
                  </Button.Label>
                </Button>
              </View>
            </ScrollView>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}

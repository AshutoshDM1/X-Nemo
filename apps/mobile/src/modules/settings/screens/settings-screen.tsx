import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Button, Chip, Dialog, PressableFeedback, Spinner, Switch } from "heroui-native";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Autobrightness,
  Bell,
  ChevronRight,
  Cpu,
  DollarCircle,
  MemoCheck,
  Shield,
  Trash9,
} from "reicon-react-native";
import { useMascotStore } from "@/components/mascot";
import { TourCard, TourSpotlightRing } from "@/components/navigation/tour-coachmark";
import { syncScheduledReminders } from "@/lib/notifications";
import { useFinanceStore } from "@/modules/finance";
import { useOnboardingStore } from "@/modules/onboarding";
import { useAppTourStore } from "@/modules/onboarding/store/app-tour.store";
import {
  clearAllConversations,
  getUserPreferences,
  type SupportedCurrency,
  type UserPreferences,
  updateUserPreferences,
} from "../api/user.api";

const CURRENCY_OPTIONS: { code: SupportedCurrency; label: string }[] = [
  { code: "USD", label: "USD ($)" },
  { code: "INR", label: "INR (₹)" },
  { code: "EUR", label: "EUR (€)" },
  { code: "GBP", label: "GBP (£)" },
  { code: "CAD", label: "CAD ($)" },
  { code: "AUD", label: "AUD ($)" },
];

export function SettingsScreen() {
  const router = useRouter();
  const { refreshSummary } = useFinanceStore();
  const { loadProfile } = useOnboardingStore();
  const setThinkingCloudEnabled = useMascotStore((s) => s.setThinkingCloudEnabled);
  const tourStep = useAppTourStore((s) => s.step);
  const setTourStep = useAppTourStore((s) => s.setStep);
  const completeTour = useAppTourStore((s) => s.completeTour);
  const resetTour = useAppTourStore((s) => s.resetTour);

  const handleReplayTour = async () => {
    await resetTour();
    setTourStep("dashboard_overview");
    router.replace("/dashboard");
  };

  useEffect(() => {
    if (tourStep === "nav_settings") {
      setTourStep("settings_memories");
    }
  }, [setTourStep, tourStep]);

  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currencyDialogOpen, setCurrencyDialogOpen] = useState(false);
  const [privacyDialogOpen, setPrivacyDialogOpen] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [isClearingChats, setIsClearingChats] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setIsLoading(true);
      void getUserPreferences()
        .then((loaded) => {
          if (active) {
            setPrefs(loaded);
            setThinkingCloudEnabled(loaded.aiTipsEnabled);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
    }, [setThinkingCloudEnabled]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/dashboard");
  };

  const handleToggle = async (
    key: keyof Pick<UserPreferences, "notificationsEnabled" | "aiTipsEnabled">,
    value: boolean,
  ) => {
    if (!prefs) return;
    const optimistic = { ...prefs, [key]: value };
    setPrefs(optimistic);
    if (key === "aiTipsEnabled") {
      setThinkingCloudEnabled(value);
    }
    try {
      const updated = await updateUserPreferences({ [key]: value });
      setPrefs(updated);
      if (key === "aiTipsEnabled") {
        setThinkingCloudEnabled(updated.aiTipsEnabled);
      }
      if (key === "notificationsEnabled") {
        await syncScheduledReminders(updated);
      }
    } catch {
      setPrefs(prefs);
      if (key === "aiTipsEnabled") {
        setThinkingCloudEnabled(prefs.aiTipsEnabled);
      }
    }
  };

  const handleSelectCurrency = async (currency: SupportedCurrency) => {
    if (!prefs) return;
    setCurrencyDialogOpen(false);
    const optimistic = { ...prefs, currency };
    setPrefs(optimistic);
    try {
      const updated = await updateUserPreferences({ currency });
      setPrefs(updated);
      await Promise.all([refreshSummary(), loadProfile(true)]);
    } catch {
      setPrefs(prefs);
    }
  };

  const handleConfirmClearConversations = async () => {
    setIsClearingChats(true);
    try {
      const res = await clearAllConversations();
      setStatusNote(`Cleared ${res.deletedCount} conversation(s).`);
      setClearDialogOpen(false);
    } catch {
      setStatusNote("Could not clear conversation history.");
      setClearDialogOpen(false);
    } finally {
      setIsClearingChats(false);
    }
  };

  const currentCurrencyLabel =
    CURRENCY_OPTIONS.find((c) => c.code === (prefs?.currency ?? "USD"))?.label ?? "USD ($)";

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
          Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 8, paddingBottom: 108 }}
        showsVerticalScrollIndicator={false}
      >
        {statusNote ? (
          <View className="rounded-2xl bg-[#EFF6FF] px-4 py-3">
            <Text className="font-sans text-[12px] font-medium text-[#0047FF]">{statusNote}</Text>
          </View>
        ) : null}

        {isLoading && !prefs ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : (
          <>
            {/* 2x2 Pastel Bento Overview */}
            <View className="gap-3">
              <View className="flex-row gap-3">
                <PressableFeedback
                  onPress={() => router.push("/settings/notifications" as Href)}
                  className="flex-1 overflow-hidden rounded-2xl bg-[#F3BAFF] px-4 py-3.5"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                        Alerts
                      </Text>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        className="font-sans mt-0.5 text-[15px] font-bold text-[#111827]"
                      >
                        {prefs?.notificationsEnabled ? "On" : "Off"}
                      </Text>
                    </View>
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                      <Bell size={18} color="#111827" />
                    </View>
                  </View>
                </PressableFeedback>

                <PressableFeedback
                  onPress={() => setCurrencyDialogOpen(true)}
                  className="flex-1 overflow-hidden rounded-2xl bg-[#FEF09C] px-4 py-3.5"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                        Currency
                      </Text>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        className="font-sans mt-0.5 text-[15px] font-bold text-[#111827]"
                      >
                        {prefs?.currency ?? "USD"}
                      </Text>
                    </View>
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                      <DollarCircle size={18} color="#111827" />
                    </View>
                  </View>
                </PressableFeedback>
              </View>

              <View className="flex-row gap-3">
                <PressableFeedback
                  onPress={() =>
                    void handleToggle("aiTipsEnabled", !(prefs?.aiTipsEnabled ?? true))
                  }
                  className="flex-1 overflow-hidden rounded-2xl bg-[#B3F7D0] px-4 py-3.5"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                        Smart AI
                      </Text>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        className="font-sans mt-0.5 text-[15px] font-bold text-[#111827]"
                      >
                        {prefs?.aiTipsEnabled ? "Active" : "Off"}
                      </Text>
                    </View>
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                      <Autobrightness size={18} color="#111827" />
                    </View>
                  </View>
                </PressableFeedback>

                <PressableFeedback
                  onPress={() => setPrivacyDialogOpen(true)}
                  className="flex-1 overflow-hidden rounded-2xl bg-[#BFE3FF] px-4 py-3.5"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="font-sans text-[12px] font-medium text-[#1F2937]/80">
                        Privacy
                      </Text>
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        className="font-sans mt-0.5 text-[15px] font-bold text-[#111827]"
                      >
                        Protected
                      </Text>
                    </View>
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-white/60">
                      <Shield size={18} color="#111827" />
                    </View>
                  </View>
                </PressableFeedback>
              </View>
            </View>

            {/* Notifications Link Card */}
            <PressableFeedback
              onPress={() => router.push("/settings/notifications" as Href)}
              accessibilityRole="button"
              accessibilityLabel="Manage Notifications & Reminders"
              className="overflow-hidden rounded-3xl bg-[#F5F5F7] p-5"
            >
              <PressableFeedback.Highlight />
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#F3BAFF]">
                    <Bell size={19} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Notifications & Reminders
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-2">
                  <Chip
                    size="sm"
                    variant="soft"
                    className={`rounded-full px-2.5 py-0.5 ${
                      prefs?.notificationsEnabled ? "bg-[#111827]" : "bg-white"
                    }`}
                  >
                    <Chip.Label
                      className={`font-sans text-[11px] font-semibold ${
                        prefs?.notificationsEnabled ? "text-white" : "text-[#6B7280]"
                      }`}
                    >
                      {prefs?.notificationsEnabled ? "On" : "Off"}
                    </Chip.Label>
                  </Chip>
                  <ChevronRight size={18} color="#6B7280" />
                </View>
              </View>
            </PressableFeedback>

            {/* AI & Display */}
            <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                AI & Display
              </Text>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#B3F7D0]">
                    <Autobrightness size={19} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Smart AI Insights
                    </Text>
                  </View>
                </View>
                <Switch
                  isSelected={prefs?.aiTipsEnabled ?? true}
                  onSelectedChange={(val) => void handleToggle("aiTipsEnabled", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>

              <View className="relative">
                <TourSpotlightRing
                  active={tourStep === "settings_memories"}
                  className="-inset-1 rounded-2xl border-2 border-[#0047FF]"
                />
                <PressableFeedback
                  onPress={() => {
                    if (tourStep === "settings_memories" || tourStep === "settings_mcp") return;
                    router.push("/settings/memories" as Href);
                  }}
                  className="overflow-hidden rounded-2xl p-1"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 flex-row items-center gap-3.5">
                      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#F6C8FF]">
                        <MemoCheck size={19} color="#111827" />
                      </View>
                      <View className="flex-1">
                        <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                          Nemo Memories
                        </Text>
                      </View>
                    </View>
                    <ChevronRight size={16} color="#6B7280" />
                  </View>
                </PressableFeedback>
              </View>

              <View className="relative">
                <TourSpotlightRing
                  active={tourStep === "settings_mcp"}
                  className="-inset-1 rounded-2xl border-2 border-[#0047FF]"
                />
                <PressableFeedback
                  onPress={() => {
                    if (tourStep === "settings_memories" || tourStep === "settings_mcp") return;
                    router.push("/settings/mcp" as Href);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Configure MCP Server and API Keys"
                  className="overflow-hidden rounded-2xl p-1"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 flex-row items-center gap-3.5">
                      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#BFE3FF]">
                        <Cpu size={19} color="#111827" />
                      </View>
                      <View className="flex-1">
                        <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                          MCP Server & API Keys
                        </Text>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Chip
                        size="sm"
                        variant="soft"
                        className="rounded-full bg-[#111827] px-2.5 py-0.5"
                      >
                        <Chip.Label className="font-sans text-[11px] font-semibold text-white">
                          API
                        </Chip.Label>
                      </Chip>
                      <ChevronRight size={16} color="#6B7280" />
                    </View>
                  </View>
                </PressableFeedback>
              </View>

              <PressableFeedback
                onPress={() => setCurrencyDialogOpen(true)}
                className="overflow-hidden rounded-2xl p-1"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF09C]">
                      <DollarCircle size={19} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Default Currency
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Chip size="sm" variant="soft" className="rounded-full bg-[#111827] px-3 py-1">
                      <Chip.Label className="font-sans text-[12px] font-semibold text-white">
                        {currentCurrencyLabel}
                      </Chip.Label>
                    </Chip>
                    <ChevronRight size={16} color="#6B7280" />
                  </View>
                </View>
              </PressableFeedback>
              <PressableFeedback
                onPress={() => void handleReplayTour()}
                accessibilityRole="button"
                accessibilityLabel="Replay App Tour"
                className="overflow-hidden rounded-2xl p-1"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#DCFCE7]">
                      <Autobrightness size={19} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Replay App Tour
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color="#6B7280" />
                </View>
              </PressableFeedback>
            </View>

            {/* Data & Privacy */}
            <View className="gap-4 rounded-3xl bg-[#F5F5F7] p-5">
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Data & Privacy
              </Text>

              <PressableFeedback
                onPress={() => setClearDialogOpen(true)}
                isDisabled={isClearingChats}
                className="overflow-hidden rounded-2xl p-1"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FEE2E2]">
                      <Trash9 size={19} color="#DC2626" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Clear Conversation History
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color="#6B7280" />
                </View>
              </PressableFeedback>

              <PressableFeedback
                onPress={() => setPrivacyDialogOpen(true)}
                className="overflow-hidden rounded-2xl p-1"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#BFE3FF]">
                      <Shield size={19} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Privacy & Data Usage
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Text className="font-sans text-[12px] font-semibold text-[#111827]">View</Text>
                    <ChevronRight size={16} color="#6B7280" />
                  </View>
                </View>
              </PressableFeedback>
            </View>
          </>
        )}
      </ScrollView>

      {/* HeroUI Dialog: Currency Picker */}
      <Dialog isOpen={currencyDialogOpen} onOpenChange={setCurrencyDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-3">
              <View className="flex-row items-center justify-between pb-1">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Default Currency
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <View className="gap-2">
                {CURRENCY_OPTIONS.map((opt) => {
                  const selected = prefs?.currency === opt.code;
                  return (
                    <PressableFeedback
                      key={opt.code}
                      onPress={() => void handleSelectCurrency(opt.code)}
                      className={`overflow-hidden rounded-2xl px-4 py-3.5 ${
                        selected ? "bg-[#111827]" : "bg-[#F5F5F7]"
                      }`}
                    >
                      <PressableFeedback.Highlight />
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`font-sans text-[14px] font-semibold ${
                            selected ? "text-white" : "text-[#111827]"
                          }`}
                        >
                          {opt.label}
                        </Text>
                        {selected ? (
                          <Chip size="sm" variant="soft" className="rounded-full bg-[#B3F7D0] px-2">
                            <Chip.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                              Active
                            </Chip.Label>
                          </Chip>
                        ) : null}
                      </View>
                    </PressableFeedback>
                  );
                })}
              </View>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      {/* HeroUI Dialog: Clear Conversation History */}
      <Dialog isOpen={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Clear Chat History
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <Dialog.Description className="font-sans text-[13px] leading-5 text-[#4B5563]">
                Are you sure you want to delete all previous Nemo AI conversations? This cannot be
                undone.
              </Dialog.Description>

              <View className="flex-row gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  onPress={() => setClearDialogOpen(false)}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Cancel
                  </Button.Label>
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  isDisabled={isClearingChats}
                  onPress={() => void handleConfirmClearConversations()}
                  className="h-11 flex-1 rounded-full bg-[#EB3B3B]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-white">
                    {isClearingChats ? "Clearing..." : "Clear All"}
                  </Button.Label>
                </Button>
              </View>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      {/* HeroUI Dialog: Privacy & Data Security */}
      <Dialog isOpen={privacyDialogOpen} onOpenChange={setPrivacyDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Privacy & Data Security
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <Dialog.Description className="font-sans text-[13px] leading-5 text-[#4B5563]">
                Your financial profile, transactions, budgets, and conversation history are stored
                privately for your account. Nemo AI only accesses your financial data during
                authenticated sessions and never shares personal records.
              </Dialog.Description>

              <Button
                variant="primary"
                size="md"
                onPress={() => setPrivacyDialogOpen(false)}
                className="mt-2 h-11 rounded-full bg-[#111827]"
              >
                <Button.Label className="font-sans text-[14px] font-semibold text-white">
                  Got it
                </Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      {tourStep === "settings_memories" ? (
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", left: 16, right: 16, bottom: 112 }}
        >
          <TourCard
            stepLabel="4 of 8"
            title="Nemo Memories"
            description="Nemo remembers your financial habits, preferences, and goals across every chat. Review, edit, or forget any memory here anytime."
            primaryLabel="Next"
            onPrimaryPress={() => setTourStep("settings_mcp")}
            onSkipPress={() => void completeTour()}
          />
        </View>
      ) : tourStep === "settings_mcp" ? (
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", left: 16, right: 16, bottom: 112 }}
        >
          <TourCard
            stepLabel="5 of 8"
            title="MCP Server & API Keys"
            description="Connect external AI tools securely to your Nemo account via MCP so they can work with your finances using scoped API keys."
            primaryLabel="Next"
            onPrimaryPress={() => setTourStep("nav_nemo_ai")}
            onSkipPress={() => void completeTour()}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

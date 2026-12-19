import { useFocusEffect, useRouter } from "expo-router";
import { Button, Card, Chip, Separator, Spinner, Switch } from "heroui-native";
import { useCallback, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, DollarCircle, Shield, Sparkles, Trash9 } from "reicon-react-native";
import { syncScheduledReminders } from "@/lib/notifications";
import { useAuth } from "@/modules/auth";
import { useFinanceStore } from "@/modules/finance";
import { useOnboardingStore } from "@/modules/onboarding";
import {
  clearAllConversations,
  getUserPreferences,
  type SupportedCurrency,
  updateUserPreferences,
  type UserPreferences,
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
  const { signOut } = useAuth();
  const { refreshSummary } = useFinanceStore();
  const { loadProfile } = useOnboardingStore();

  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [isClearingChats, setIsClearingChats] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setIsLoading(true);
      void getUserPreferences()
        .then((loaded) => {
          if (active) setPrefs(loaded);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const handleToggle = async (
    key: keyof Pick<
      UserPreferences,
      | "notificationsEnabled"
      | "budgetReminders"
      | "goalReminders"
      | "spendingAlerts"
      | "monthlySummary"
      | "aiTipsEnabled"
    >,
    value: boolean,
  ) => {
    if (!prefs) return;
    const optimistic = { ...prefs, [key]: value };
    setPrefs(optimistic);
    try {
      const updated = await updateUserPreferences({ [key]: value });
      setPrefs(updated);
      await syncScheduledReminders(updated);
    } catch {
      setPrefs(prefs);
    }
  };

  const handleSelectCurrency = async (currency: SupportedCurrency) => {
    if (!prefs) return;
    setCurrencyModalOpen(false);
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

  const handleClearConversations = () => {
    Alert.alert(
      "Clear Conversation History",
      "Are you sure you want to delete all previous Nemo AI chats? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            setIsClearingChats(true);
            void clearAllConversations()
              .then((res) => {
                setStatusNote(`Cleared ${res.deletedCount} conversation(s).`);
              })
              .catch(() => {
                setStatusNote("Could not clear conversation history.");
              })
              .finally(() => setIsClearingChats(false));
          },
        },
      ],
    );
  };

  const handleLogout = async () => {
    await signOut();
    router.replace("/welcome");
  };

  const currentCurrencyLabel =
    CURRENCY_OPTIONS.find((c) => c.code === (prefs?.currency ?? "USD"))?.label ?? "USD ($)";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 104 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text className="font-sans text-[22px] font-bold text-[#111827]">Settings</Text>
          <Text className="font-sans text-[13px] text-[#6B7280]">
            Notifications, currency, AI & privacy preferences
          </Text>
        </View>

        {statusNote ? (
          <View className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-3.5 py-2.5">
            <Text className="font-sans text-[12px] font-medium text-[#0047FF]">{statusNote}</Text>
          </View>
        ) : null}

        {isLoading && !prefs ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : (
          <>
            {/* Notifications */}
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3.5 p-4">
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Notifications & Reminders
                </Text>

                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF]">
                      <Bell size={18} color="#0047FF" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Enable Notifications
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        Allow reminders & budget alerts
                      </Text>
                    </View>
                  </View>
                  <Switch
                    isSelected={prefs?.notificationsEnabled ?? true}
                    onSelectedChange={(val) => void handleToggle("notificationsEnabled", val)}
                  />
                </View>

                {prefs?.notificationsEnabled ? (
                  <>
                    <Separator className="bg-[#F1F5F9]" />
                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[13px] font-medium text-[#374151]">
                        Monthly Budget Reminders
                      </Text>
                      <Switch
                        isSelected={prefs.budgetReminders}
                        onSelectedChange={(val) => void handleToggle("budgetReminders", val)}
                      />
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[13px] font-medium text-[#374151]">
                        Savings Goal Reminders
                      </Text>
                      <Switch
                        isSelected={prefs.goalReminders}
                        onSelectedChange={(val) => void handleToggle("goalReminders", val)}
                      />
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[13px] font-medium text-[#374151]">
                        Spending Limit Alerts (80%+)
                      </Text>
                      <Switch
                        isSelected={prefs.spendingAlerts}
                        onSelectedChange={(val) => void handleToggle("spendingAlerts", val)}
                      />
                    </View>

                    <View className="flex-row items-center justify-between">
                      <Text className="font-sans text-[13px] font-medium text-[#374151]">
                        Monthly Financial Summaries
                      </Text>
                      <Switch
                        isSelected={prefs.monthlySummary}
                        onSelectedChange={(val) => void handleToggle("monthlySummary", val)}
                      />
                    </View>
                  </>
                ) : null}
              </Card.Body>
            </Card>

            {/* AI & Display */}
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3.5 p-4">
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  AI & Display
                </Text>

                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EEF2FF]">
                      <Sparkles size={18} color="#4F46E5" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Smart AI Insights
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        Proactive budget tips from Nemo
                      </Text>
                    </View>
                  </View>
                  <Switch
                    isSelected={prefs?.aiTipsEnabled ?? true}
                    onSelectedChange={(val) => void handleToggle("aiTipsEnabled", val)}
                  />
                </View>

                <Separator className="bg-[#F1F5F9]" />

                <Pressable
                  onPress={() => setCurrencyModalOpen(true)}
                  className="flex-row items-center justify-between gap-3"
                >
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6]">
                      <DollarCircle size={18} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Default Currency
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        Tap to change display currency
                      </Text>
                    </View>
                  </View>
                  <Chip size="sm" variant="soft" className="rounded-full bg-[#EFF6FF] px-2.5 py-1">
                    <Chip.Label className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      {currentCurrencyLabel}
                    </Chip.Label>
                  </Chip>
                </Pressable>
              </Card.Body>
            </Card>

            {/* Data & Privacy */}
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3.5 p-4">
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Data & Privacy
                </Text>

                <Pressable
                  onPress={handleClearConversations}
                  disabled={isClearingChats}
                  className="flex-row items-center justify-between gap-3"
                >
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#FEF2F2]">
                      <Trash9 size={18} color="#DC2626" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Clear Conversation History
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        Delete all previous chats with Nemo
                      </Text>
                    </View>
                  </View>
                </Pressable>

                <Separator className="bg-[#F1F5F9]" />

                <Pressable
                  onPress={() => setPrivacyModalOpen(true)}
                  className="flex-row items-center justify-between gap-3"
                >
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6]">
                      <Shield size={18} color="#374151" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                        Privacy & Data Usage
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        How Nemo protects your financial data
                      </Text>
                    </View>
                  </View>
                  <Text className="font-sans text-[12px] font-medium text-[#0047FF]">View</Text>
                </Pressable>
              </Card.Body>
            </Card>

            <Button
              variant="danger-soft"
              size="lg"
              onPress={() => void handleLogout()}
              className="h-12 w-full rounded-full border border-[#FECACA] bg-[#FEF2F2]"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-[#DC2626]">
                Log Out
              </Button.Label>
            </Button>
          </>
        )}
      </ScrollView>

      {/* Currency Picker Modal */}
      <Modal
        visible={currencyModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCurrencyModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="gap-3 rounded-t-3xl bg-white p-5 pb-8">
            <View className="flex-row items-center justify-between pb-1">
              <Text className="font-sans text-[17px] font-bold text-[#111827]">
                Select Default Currency
              </Text>
              <Pressable onPress={() => setCurrencyModalOpen(false)}>
                <Text className="font-sans text-[14px] font-medium text-[#6B7280]">Close</Text>
              </Pressable>
            </View>

            {CURRENCY_OPTIONS.map((opt) => {
              const selected = prefs?.currency === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => void handleSelectCurrency(opt.code)}
                  className={`flex-row items-center justify-between rounded-xl px-4 py-3 ${
                    selected ? "bg-[#EFF6FF]" : "bg-[#F8FAFC]"
                  }`}
                >
                  <Text
                    className={`font-sans text-[14px] font-semibold ${
                      selected ? "text-[#0047FF]" : "text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </Text>
                  {selected ? (
                    <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      Active
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Privacy Modal */}
      <Modal
        visible={privacyModalOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setPrivacyModalOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-5">
          <View className="w-full gap-3 rounded-3xl bg-white p-5">
            <Text className="font-sans text-[17px] font-bold text-[#111827]">
              Privacy & Data Security
            </Text>
            <Text className="font-sans text-[13px] leading-5 text-[#4B5563]">
              Your financial profile, transactions, budgets, and conversation history are stored
              privately for your account. Nemo AI only accesses your financial data during your
              authenticated sessions to answer your questions and never shares your personal records
              with other users.
            </Text>
            <Text className="font-sans text-[13px] leading-5 text-[#4B5563]">
              You can edit your financial profile, delete individual transactions, or clear your
              entire conversation history anytime from Settings.
            </Text>
            <Button
              variant="primary"
              size="md"
              onPress={() => setPrivacyModalOpen(false)}
              className="mt-2 h-11 rounded-full bg-[#0047FF]"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-white">
                Got it
              </Button.Label>
            </Button>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

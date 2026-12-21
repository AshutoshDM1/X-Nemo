import { useFocusEffect, useRouter } from "expo-router";
import { Button, Spinner, Switch } from "heroui-native";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Bell, BellRing, Calendar, ChartTrend, Sparkles } from "reicon-react-native";
import { syncExpoPushToken, syncScheduledReminders } from "@/lib/notifications";
import { getUserPreferences, type UserPreferences, updateUserPreferences } from "../api/user.api";

export function NotificationsScreen() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/settings");
  };

  const handleToggle = async (
    key: keyof Pick<
      UserPreferences,
      | "notificationsEnabled"
      | "budgetReminders"
      | "goalReminders"
      | "spendingAlerts"
      | "monthlySummary"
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
      if (updated.notificationsEnabled) {
        const token = await syncExpoPushToken(updated.expoPushToken);
        if (token && token !== updated.expoPushToken) {
          setPrefs((prev) => (prev ? { ...prev, expoPushToken: token } : prev));
        }
      }
    } catch {
      setPrefs(prefs);
    }
  };

  const masterEnabled = prefs?.notificationsEnabled ?? true;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      <View className="flex-row items-center gap-3 bg-white px-5 pt-2 pb-3">
        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={handleBack}
          accessibilityLabel="Back to settings"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <ArrowLeft size={18} color="#111827" />
        </Button>

        <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
          Notifications
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 8, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && !prefs ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : (
          <>
            {/* Accent Hero Card */}
            <View className="flex-row items-center justify-between rounded-3xl bg-[#F3BAFF] p-5">
              <View className="flex-1 pr-3">
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#1F2937]/70">
                  Reminders & Alerts
                </Text>
                <Text className="font-sans mt-1 text-[20px] font-bold text-[#111827]">
                  {masterEnabled ? "Notifications Active" : "Notifications Paused"}
                </Text>
                <Text className="font-sans mt-0.5 text-[12px] text-[#1F2937]/80">
                  Stay on top of budgets, goals & spending limits
                </Text>
              </View>
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white/70">
                <BellRing size={22} color="#111827" />
              </View>
            </View>

            {/* Master Toggle */}
            <View className="rounded-3xl bg-[#F5F5F7] p-5">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#111827]">
                    <Bell size={19} color="#FFFFFF" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Enable Notifications
                    </Text>
                  </View>
                </View>
                <Switch
                  isSelected={masterEnabled}
                  onSelectedChange={(val) => void handleToggle("notificationsEnabled", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>
            </View>

            {/* Granular Controls */}
            <View
              className={`gap-4 rounded-3xl bg-[#F5F5F7] p-5 ${
                masterEnabled ? "opacity-100" : "opacity-50"
              }`}
            >
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Alert Categories
              </Text>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF09C]">
                    <Calendar size={18} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Monthly Budget Reminders
                    </Text>
                  </View>
                </View>
                <Switch
                  isDisabled={!masterEnabled}
                  isSelected={prefs?.budgetReminders ?? true}
                  onSelectedChange={(val) => void handleToggle("budgetReminders", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#B3F7D0]">
                    <Sparkles size={18} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Savings Goal Reminders
                    </Text>
                  </View>
                </View>
                <Switch
                  isDisabled={!masterEnabled}
                  isSelected={prefs?.goalReminders ?? true}
                  onSelectedChange={(val) => void handleToggle("goalReminders", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FEE2E2]">
                    <ChartTrend size={18} color="#DC2626" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Spending Limit Alerts (80%+)
                    </Text>
                  </View>
                </View>
                <Switch
                  isDisabled={!masterEnabled}
                  isSelected={prefs?.spendingAlerts ?? true}
                  onSelectedChange={(val) => void handleToggle("spendingAlerts", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>

              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 flex-row items-center gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#BFE3FF]">
                    <BellRing size={18} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Monthly Financial Summaries
                    </Text>
                  </View>
                </View>
                <Switch
                  isDisabled={!masterEnabled}
                  isSelected={prefs?.monthlySummary ?? true}
                  onSelectedChange={(val) => void handleToggle("monthlySummary", val)}
                  animation={{
                    backgroundColor: { value: ["#D1D5DB", "#111827"] },
                  }}
                />
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

import { Card, Chip, Separator, Switch } from "heroui-native";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, DollarCircle, Lock, Shield, Sparkles } from "reicon-react-native";

export function SettingsScreen() {
  const [pushEnabled, setPushEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [aiTipsEnabled, setAiTipsEnabled] = useState(true);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text className="font-sans text-[22px] font-bold text-[#111827]">Settings</Text>
          <Text className="font-sans text-[13px] text-[#6B7280]">
            App preferences, security & AI behavior
          </Text>
        </View>

        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="gap-3.5 p-4">
            <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Preferences
            </Text>

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF]">
                  <Bell size={18} color="#0047FF" />
                </View>
                <View className="flex-1">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Notifications
                  </Text>
                  <Text className="font-sans text-[12px] text-[#6B7280]">
                    Spending alerts & bill reminders
                  </Text>
                </View>
              </View>
              <Switch isSelected={pushEnabled} onSelectedChange={setPushEnabled} />
            </View>

            <Separator className="bg-[#F1F5F9]" />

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
              <Switch isSelected={aiTipsEnabled} onSelectedChange={setAiTipsEnabled} />
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6]">
                  <DollarCircle size={18} color="#111827" />
                </View>
                <View className="flex-1">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Default Currency
                  </Text>
                  <Text className="font-sans text-[12px] text-[#6B7280]">
                    Display currency across cards
                  </Text>
                </View>
              </View>
              <Chip size="sm" variant="soft" className="rounded-full bg-[#F3F4F6] px-2.5 py-1">
                <Chip.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                  USD ($)
                </Chip.Label>
              </Chip>
            </View>
          </Card.Body>
        </Card>

        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="gap-3.5 p-4">
            <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Security
            </Text>

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#ECFDF5]">
                  <Lock size={18} color="#059669" />
                </View>
                <View className="flex-1">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Biometric Lock
                  </Text>
                  <Text className="font-sans text-[12px] text-[#6B7280]">
                    Require Face ID / Fingerprint
                  </Text>
                </View>
              </View>
              <Switch isSelected={biometricEnabled} onSelectedChange={setBiometricEnabled} />
            </View>

            <Separator className="bg-[#F1F5F9]" />

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6]">
                  <Shield size={18} color="#374151" />
                </View>
                <View className="flex-1">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    App Version
                  </Text>
                  <Text className="font-sans text-[12px] text-[#6B7280]">Nemo Mobile</Text>
                </View>
              </View>
              <Text className="font-sans text-[13px] font-medium text-[#6B7280]">v1.0.0</Text>
            </View>
          </Card.Body>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

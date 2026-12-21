import { Button, Chip, Spinner } from "heroui-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { Check, FileText, Logout, Mic, MicOff, Pen } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { getCurrencySymbol } from "@/modules/transactions/utils/formatters";
import { extractOnboardingFromVoice, type OnboardingPayload } from "../api/finance.api";
import { useHandsFreeVoice } from "../hooks/use-hands-free-voice";

type VoiceOnboardingViewProps = {
  currentPayload: OnboardingPayload;
  isSaving: boolean;
  isEditMode: boolean;
  errorMsg?: string | null;
  onApplyExtracted: (extracted: OnboardingPayload) => Promise<void>;
  onSwitchToManual: () => void;
  onUploadStatement: () => void;
  onFinish: () => Promise<void>;
  onCloseEdit: () => void;
  onLogout: () => Promise<void>;
};

const INITIAL_NEMO_MESSAGE =
  "Hi! Let's set up your profile one question at a time. First, what's your age range, employment status, and occupation?";

const WAVE_WEIGHTS = [0.45, 0.85, 1.0, 0.75, 0.5] as const;

function VoiceWaveBar({
  audioLevel,
  weight,
  active,
}: {
  audioLevel: number;
  weight: number;
  active: boolean;
}) {
  const height = useSharedValue(4);

  useEffect(() => {
    const target = active ? Math.max(4, Math.round(4 + audioLevel * 14 * weight)) : 4;
    height.value = withTiming(target, { duration: 100 });
  }, [active, audioLevel, height, weight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={`w-[2.5px] rounded-full ${active ? "bg-[#111827]" : "bg-[#9CA3AF]"}`}
    />
  );
}

function VoiceWaveBars({ audioLevel, active }: { audioLevel: number; active: boolean }) {
  return (
    <View className="h-4 flex-row items-center gap-[2.5px]">
      {WAVE_WEIGHTS.map((weight, idx) => (
        <VoiceWaveBar key={`wave-${idx}`} audioLevel={audioLevel} weight={weight} active={active} />
      ))}
    </View>
  );
}

export function VoiceOnboardingView({
  currentPayload,
  isSaving,
  isEditMode,
  errorMsg,
  onApplyExtracted,
  onSwitchToManual,
  onUploadStatement,
  onFinish,
  onCloseEdit,
  onLogout,
}: VoiceOnboardingViewProps) {
  const [nemoReply, setNemoReply] = useState(INITIAL_NEMO_MESSAGE);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isReadyToFinish, setIsReadyToFinish] = useState(false);
  const [currencyExplicitlyCaptured, setCurrencyExplicitlyCaptured] = useState(
    () => isEditMode && Boolean(currentPayload.currency),
  );
  const [savingsExplicitlyCaptured, setSavingsExplicitlyCaptured] = useState(false);
  const [replyPulse, setReplyPulse] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      setLastTranscript(transcript);
      setIsExtracting(true);
      try {
        const payloadForAi: OnboardingPayload = currencyExplicitlyCaptured
          ? currentPayload
          : (({ currency: _ignored, ...rest }) => rest)(currentPayload);
        const result = await extractOnboardingFromVoice(transcript, payloadForAi);
        if (
          typeof result.extractedFields.currency === "string" &&
          result.extractedFields.currency
        ) {
          setCurrencyExplicitlyCaptured(true);
        }
        if (typeof result.extractedFields.currentSavings === "number") {
          setSavingsExplicitlyCaptured(true);
        }
        await onApplyExtracted(result.extractedFields);
        setNemoReply(result.replyText);
        if (result.isCompleteSuggestion) {
          setIsReadyToFinish(true);
        }
        setReplyPulse(true);
        setTimeout(() => setReplyPulse(false), 1600);
      } catch {
        setNemoReply("I didn't quite catch that clearly. Could you say that one more time?");
      } finally {
        setIsExtracting(false);
      }
    },
    [currencyExplicitlyCaptured, currentPayload, onApplyExtracted],
  );

  const {
    status,
    isPaused,
    audioLevel,
    voiceError,
    togglePause,
    pauseMic,
    retryListening,
    submitCurrentChunk,
  } = useHandsFreeVoice({
    enabled: true,
    onTranscript: handleTranscript,
  });

  const mascotState: MascotState = useMemo(() => {
    if (isReadyToFinish && isPaused) return "happy";
    if (isPaused) return "sleeping";
    if (status === "error") return "error";
    if (isExtracting || status === "processing") return "thinking";
    if (replyPulse) return isReadyToFinish ? "happy" : "speaking";
    if (status === "speech_detected" || status === "listening") return "listening";
    return "idle";
  }, [isExtracting, isPaused, isReadyToFinish, replyPulse, status]);

  const statusLabel = useMemo(() => {
    if (isPaused) return "Paused · Tap to resume";
    if (status === "error") return "Mic error · Tap to retry";
    if (isExtracting || status === "processing") return "Updating profile...";
    if (status === "speech_detected") return "Listening";
    if (status === "listening") return "Listening";
    return "Ready";
  }, [isExtracting, isPaused, status]);

  const checklistItems = useMemo(() => {
    const currency = currencyExplicitlyCaptured ? currentPayload.currency || "USD" : null;
    const currencySymbol = currency ? getCurrencySymbol(currency) : "";
    const expenses = currentPayload.monthlyExpenses ?? {};
    const expenseEntries = Object.entries(expenses).filter(
      ([, amount]) => typeof amount === "number" && amount > 0,
    );
    const totalExpenses = expenseEntries.reduce((sum, [, amount]) => sum + (amount ?? 0), 0);
    const goals = currentPayload.financialGoals ?? [];
    const challenges = currentPayload.financialChallenges ?? [];

    return [
      {
        key: "ageRange",
        label: "Age Range",
        value: currentPayload.ageRange || null,
        captured: Boolean(currentPayload.ageRange),
      },
      {
        key: "employmentStatus",
        label: "Employment",
        value: currentPayload.employmentStatus || null,
        captured: Boolean(currentPayload.employmentStatus),
      },
      {
        key: "occupation",
        label: "Occupation",
        value: currentPayload.occupation || null,
        captured: Boolean(currentPayload.occupation),
      },
      {
        key: "currency",
        label: "Currency",
        value: currency ? `${currency} (${currencySymbol})` : null,
        captured: Boolean(currency),
      },
      {
        key: "monthlyIncome",
        label: "Monthly Income",
        value:
          currentPayload.monthlyIncome && currentPayload.monthlyIncome > 0
            ? `${currencySymbol}${currentPayload.monthlyIncome.toLocaleString()}`
            : null,
        captured: Boolean(currentPayload.monthlyIncome && currentPayload.monthlyIncome > 0),
      },
      {
        key: "primaryIncomeSource",
        label: "Income Source",
        value: currentPayload.primaryIncomeSource || null,
        captured: Boolean(currentPayload.primaryIncomeSource),
      },
      {
        key: "payFrequency",
        label: "Pay Cycle",
        value: currentPayload.payFrequency || null,
        captured: Boolean(
          currentPayload.payFrequency &&
            currentPayload.monthlyIncome &&
            currentPayload.monthlyIncome > 0,
        ),
      },
      {
        key: "currentSavings",
        label: "Current Savings",
        value:
          typeof currentPayload.currentSavings === "number" &&
          (currentPayload.currentSavings > 0 || savingsExplicitlyCaptured)
            ? `${currencySymbol}${currentPayload.currentSavings.toLocaleString()}`
            : null,
        captured:
          typeof currentPayload.currentSavings === "number" &&
          (currentPayload.currentSavings > 0 || savingsExplicitlyCaptured),
      },
      {
        key: "monthlyExpenses",
        label: "Monthly Expenses",
        value:
          totalExpenses > 0
            ? `${currencySymbol}${totalExpenses.toLocaleString()}/mo (${expenseEntries.length})`
            : null,
        captured: totalExpenses > 0,
      },
      {
        key: "financialGoals",
        label: "Financial Goals",
        value: goals.length > 0 ? goals.join(", ") : null,
        captured: goals.length > 0,
      },
      {
        key: "financialChallenges",
        label: "Challenges",
        value: challenges.length > 0 ? challenges.join(", ") : null,
        captured: challenges.length > 0,
      },
    ];
  }, [currencyExplicitlyCaptured, currentPayload, savingsExplicitlyCaptured]);

  const capturedCount = useMemo(
    () => checklistItems.filter((item) => item.captured).length,
    [checklistItems],
  );

  const preExpenseRequiredReady = useMemo(() => {
    const requiredKeys = new Set([
      "ageRange",
      "employmentStatus",
      "occupation",
      "currency",
      "monthlyIncome",
      "primaryIncomeSource",
      "payFrequency",
      "currentSavings",
      "financialGoals",
      "financialChallenges",
    ]);
    return checklistItems
      .filter((item) => requiredKeys.has(item.key))
      .every((item) => item.captured);
  }, [checklistItems]);

  const allRequiredReady = useMemo(
    () => checklistItems.every((item) => item.captured),
    [checklistItems],
  );

  useEffect(() => {
    if (!allRequiredReady) return;
    const timer = setTimeout(() => {
      pauseMic();
      setIsReadyToFinish(true);
      setNemoReply(
        "All profile details are captured! Tap Upload PDF below to import your bank statement, or tap Continue to finish.",
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [allRequiredReady, pauseMic]);

  const canUploadPdf = preExpenseRequiredReady || allRequiredReady || isReadyToFinish;
  const canContinue = allRequiredReady;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between gap-2 bg-white px-5 pt-2 pb-3">
        <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
          Voice Setup
        </Text>

        <View className="flex-row items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onPress={onSwitchToManual}
            className="h-9 rounded-full bg-[#F3F4F6] px-3.5"
          >
            <Pen size={13} color="#111827" />
            <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
              Manual
            </Button.Label>
          </Button>

          <Pressable
            onPress={() => setMenuOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="More options"
            className="h-9 w-9 items-center justify-center rounded-full bg-[#F3F4F6] active:opacity-75"
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Circle cx={12} cy={5} r={2} fill="#111827" />
              <Circle cx={12} cy={12} r={2} fill="#111827" />
              <Circle cx={12} cy={19} r={2} fill="#111827" />
            </Svg>
          </Pressable>

          {isEditMode ? (
            <Button
              isIconOnly
              variant="primary"
              size="sm"
              onPress={onCloseEdit}
              accessibilityLabel="Close"
              className="h-9 w-9 rounded-full bg-[#111827]"
            >
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="#FFFFFF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Button>
          ) : null}
        </View>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable onPress={() => setMenuOpen(false)} className="flex-1 bg-black/20">
          <View className="items-end px-5 pt-14">
            <View
              style={{
                shadowColor: "#111827",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.14,
                shadowRadius: 16,
                elevation: 8,
              }}
              className="w-48 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white py-1.5"
            >
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  void onLogout();
                }}
                className="flex-row items-center gap-2.5 px-4 py-3 active:bg-[#FEE2E2]/50"
              >
                <Logout size={16} color="#DC2626" />
                <Text className="font-sans text-[14px] font-semibold text-[#DC2626]">Log Out</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {errorMsg ? (
        <View className="mx-5 mb-1 rounded-2xl bg-[#FEE2E2] px-3.5 py-2">
          <Text className="font-sans text-center text-[12px] font-medium text-[#DC2626]">
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Centered Mascot Stage */}
        <View className="items-center justify-center pt-2">
          <Mascot size={188} state={mascotState} audioLevel={audioLevel} interactive={false} />

          <View className="mt-3 flex-row items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onPress={status === "error" ? retryListening : togglePause}
              isDisabled={isExtracting || status === "processing"}
              className={`h-10 rounded-full px-4 ${
                isPaused ? "bg-[#F3F4F6]" : "border border-[#E5E7EB] bg-[#F5F5F7]"
              }`}
            >
              {isExtracting || status === "processing" ? (
                <Spinner size="sm" color="#111827" />
              ) : isPaused ? (
                <MicOff size={15} color="#6B7280" />
              ) : status === "error" ? (
                <Mic size={15} color="#DC2626" />
              ) : (
                <>
                  <View className="h-3 w-3 rounded-[3px] bg-[#EF4444]" />
                  <VoiceWaveBars
                    audioLevel={audioLevel}
                    active={status === "speech_detected" || audioLevel > 0.08}
                  />
                </>
              )}
              <Button.Label className="font-sans text-[12.5px] font-semibold text-[#111827]">
                {statusLabel}
              </Button.Label>
            </Button>

            {!isPaused &&
            !isExtracting &&
            (status === "listening" || status === "speech_detected") ? (
              <Button
                variant="primary"
                size="sm"
                onPress={() => void submitCurrentChunk()}
                className="h-10 rounded-full bg-[#111827] px-4"
              >
                <Button.Label className="font-sans text-[12.5px] font-semibold text-white">
                  Send
                </Button.Label>
              </Button>
            ) : null}
          </View>
        </View>

        {/* Nemo Text Response */}
        <View className="gap-2 rounded-3xl bg-[#F5F5F7] p-5">
          <Text className="font-sans text-[15px] font-semibold leading-6 text-[#111827]">
            {nemoReply}
          </Text>
          {lastTranscript ? (
            <Text className="font-sans text-[12px] italic text-[#6B7280]">
              You said: &ldquo;{lastTranscript}&rdquo;
            </Text>
          ) : null}
        </View>

        {voiceError ? (
          <View className="flex-row items-center justify-between gap-3 rounded-2xl bg-[#FEE2E2] px-4 py-3">
            <Text className="flex-1 font-sans text-[12.5px] font-medium text-[#DC2626]">
              {voiceError}
            </Text>
            <Button
              variant="secondary"
              size="sm"
              onPress={retryListening}
              className="h-8 rounded-full bg-white px-3"
            >
              <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                Retry
              </Button.Label>
            </Button>
          </View>
        ) : null}

        {/* Live Extracted Profile Checklist */}
        <View className="gap-3 rounded-3xl bg-[#F5F5F7] p-5">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[15px] font-bold text-[#111827]">Captured Profile</Text>
            <Chip size="sm" variant="soft" className="rounded-full bg-white px-2.5">
              <Chip.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                {capturedCount}/{checklistItems.length}
              </Chip.Label>
            </Chip>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {checklistItems.map((item) => (
              <View
                key={item.key}
                className={`min-w-[47%] flex-1 rounded-2xl border px-3 py-2.5 ${
                  item.captured ? "border-[#86EFAC] bg-[#DCFCE7]" : "border-[#E5E7EB] bg-white/70"
                }`}
              >
                <View className="flex-row items-center justify-between gap-1.5">
                  <Text
                    numberOfLines={1}
                    className={`font-sans text-[11px] font-medium ${
                      item.captured ? "text-[#065F46]" : "text-[#9CA3AF]"
                    }`}
                  >
                    {item.label}
                  </Text>
                  {item.captured ? <Check size={13} color="#059669" /> : null}
                </View>
                <Text
                  numberOfLines={1}
                  className={`font-sans mt-0.5 text-[13px] ${
                    item.captured ? "font-bold text-[#111827]" : "font-medium text-[#9CA3AF]"
                  }`}
                >
                  {item.value ?? "Pending"}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="flex-row items-center gap-3 bg-white px-5 pt-2 pb-4">
        <Button
          variant="secondary"
          size="lg"
          onPress={onUploadStatement}
          isDisabled={isSaving || !canUploadPdf}
          className={`h-[52px] flex-[1.2] rounded-full bg-[#F3F4F6] px-4 ${
            !canUploadPdf ? "opacity-45" : ""
          }`}
        >
          <FileText size={16} color="#111827" />
          <Button.Label
            numberOfLines={1}
            className="font-sans text-[13.5px] font-semibold text-[#111827]"
          >
            Upload PDF
          </Button.Label>
        </Button>

        <Button
          variant="primary"
          size="lg"
          onPress={() => void onFinish()}
          isDisabled={isSaving || !canContinue}
          className={`h-[52px] flex-[1.6] rounded-full bg-[#111827] px-5 ${
            !canContinue ? "opacity-40" : ""
          }`}
        >
          <Button.Label
            numberOfLines={1}
            className="font-sans text-[14px] font-semibold text-white"
          >
            {isSaving ? "Saving..." : "Continue"}
          </Button.Label>
        </Button>
      </View>
    </SafeAreaView>
  );
}

import { Button, Chip, Spinner } from "heroui-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { Check, FileText, Logout, Mic, MicOff, Pen } from "reicon-react-native";
import { ScrollingWaveform } from "@/components/audio/scrolling-waveform";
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

type SetupStage = "intro_greet" | "intro_mic_guide" | "active_setup";

const NEXT_QUESTION_BY_KEY: Record<string, string> = {
  ageRange: "How old are you?",
  employmentStatus: "What's your current employment status?",
  occupation: "What do you do for work? You can say none if not applicable.",
  currency: "Which currency do you mainly use, like INR, USD, or EUR?",
  monthlyIncome: "Roughly what's your monthly income?",
  primaryIncomeSource:
    "What's your main source of income — salary, freelance, business, or something else?",
  payFrequency: "How often do you get paid — monthly, bi-weekly, weekly, or annually?",
  currentSavings: "How much do you currently have in savings? Saying zero or none is totally fine.",
  monthlyExpenses:
    "What are your main monthly expenses, like rent or groceries? You can say none if you don't have any.",
  financialGoals:
    "What's your main financial goal right now? You can say none if you're just exploring.",
  financialChallenges:
    "Do you face any challenges managing your finances? You can say none if everything feels smooth.",
};

function getFirstMissingQuestion(payload: OnboardingPayload, includeCurrency: boolean): string {
  const expenses = payload.monthlyExpenses ?? {};
  const hasExpenses = Object.values(expenses).some((v) => typeof v === "number" && v > 0);
  const hasIncome = Boolean(payload.monthlyIncome && payload.monthlyIncome > 0);
  const checks: Array<[string, boolean]> = [
    ["ageRange", Boolean(payload.ageRange)],
    ["employmentStatus", Boolean(payload.employmentStatus)],
    ["occupation", Boolean(payload.occupation)],
    ["currency", includeCurrency],
    ["monthlyIncome", hasIncome],
    ["primaryIncomeSource", Boolean(payload.primaryIncomeSource)],
    ["payFrequency", Boolean(payload.payFrequency && hasIncome)],
    ["currentSavings", typeof payload.currentSavings === "number" && payload.currentSavings > 0],
    ["monthlyExpenses", hasExpenses],
    ["financialGoals", Boolean(payload.financialGoals && payload.financialGoals.length > 0)],
    [
      "financialChallenges",
      Boolean(payload.financialChallenges && payload.financialChallenges.length > 0),
    ],
  ];

  const firstMissing = checks.find(([, done]) => !done)?.[0];
  if (!firstMissing) {
    return "All profile details are captured! Tap Continue below to finish setup.";
  }
  return NEXT_QUESTION_BY_KEY[firstMissing] ?? NEXT_QUESTION_BY_KEY.ageRange;
}

const INTRO_GREET_MESSAGE =
  "Hi! I'm Nemo, your personal finance companion. I'll help set up your profile through a quick, easy conversation.";

const INTRO_MIC_GUIDE_MESSAGE =
  "To talk with me, just tap the mic button below and say hi so we can test it out together.";

function SpotlightPulse({ active }: { active: boolean }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: 1350, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );
  }, [active, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: active ? (1 - pulse.value) * 0.65 : 0,
    transform: [{ scale: 1 + pulse.value * 0.24 }],
  }));

  if (!active) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={ringStyle}
      className="absolute -inset-1.5 rounded-full border-2 border-[#0047FF]"
    />
  );
}

function CoachmarkTooltip({ label }: { label: string }) {
  const bob = useSharedValue(0);

  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 680, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 680, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [bob]);

  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.duration(260)}
      exiting={FadeOutUp.duration(150)}
      style={bobStyle}
      className="mb-2 items-center"
    >
      <View className="rounded-full bg-[#111827] px-3.5 py-1.5 shadow-sm">
        <Text className="font-sans text-[12px] font-semibold text-white">{label}</Text>
      </View>
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: 6,
          borderRightWidth: 6,
          borderTopWidth: 6,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderTopColor: "#111827",
        }}
      />
    </Animated.View>
  );
}

function ChecklistTile({
  label,
  value,
  captured,
}: {
  label: string;
  value: string | null;
  captured: boolean;
}) {
  const scale = useSharedValue(1);
  const wasCapturedRef = useRef(captured);

  useEffect(() => {
    if (!wasCapturedRef.current && captured) {
      scale.value = withSequence(
        withSpring(1.06, { damping: 9, stiffness: 260 }),
        withSpring(1, { damping: 12, stiffness: 180 }),
      );
    }
    wasCapturedRef.current = captured;
  }, [captured, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={`min-w-[47%] flex-1 rounded-2xl border px-3 py-2.5 ${
        captured ? "border-[#86EFAC] bg-[#DCFCE7]" : "border-[#E5E7EB] bg-white/70"
      }`}
    >
      <View className="flex-row items-center justify-between gap-1.5">
        <Text
          numberOfLines={1}
          className={`font-sans text-[11px] font-medium ${
            captured ? "text-[#065F46]" : "text-[#9CA3AF]"
          }`}
        >
          {label}
        </Text>
        {captured ? (
          <Animated.View entering={FadeIn.duration(180)}>
            <Check size={13} color="#059669" />
          </Animated.View>
        ) : null}
      </View>
      <Text
        numberOfLines={1}
        className={`font-sans mt-0.5 text-[13px] ${
          captured ? "font-bold text-[#111827]" : "font-medium text-[#9CA3AF]"
        }`}
      >
        {value ?? "Pending"}
      </Text>
    </Animated.View>
  );
}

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
  const [currencyExplicitlyCaptured, setCurrencyExplicitlyCaptured] = useState(
    () =>
      (isEditMode && Boolean(currentPayload.currency)) ||
      Boolean(
        currentPayload.monthlyIncome && currentPayload.monthlyIncome > 0 && currentPayload.currency,
      ),
  );
  const [stage, setStage] = useState<SetupStage>(() =>
    isEditMode ? "active_setup" : "intro_greet",
  );
  const [micEnabled, setMicEnabled] = useState(() => isEditMode);
  const [nemoReply, setNemoReply] = useState(() => {
    if (!isEditMode) return INTRO_GREET_MESSAGE;
    const includeCurrency = Boolean(currentPayload.currency);
    return `Let's pick up where you left off. ${getFirstMissingQuestion(currentPayload, includeCurrency)}`;
  });
  const [replyVersion, setReplyVersion] = useState(0);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isReadyToFinish, setIsReadyToFinish] = useState(false);
  const [resolvedNoneFields, setResolvedNoneFields] = useState<string[]>([]);
  const [replyPulse, setReplyPulse] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const cardFlash = useSharedValue(0);
  const progressAnim = useSharedValue(0);

  const stageRef = useRef(stage);
  const isSetupCompleteRef = useRef(false);
  const hasAnnouncedCompletionRef = useRef(false);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  const handleAdvanceToMicGuide = useCallback(() => {
    setStage("intro_mic_guide");
    setNemoReply(INTRO_MIC_GUIDE_MESSAGE);
    setReplyVersion((v) => v + 1);
    cardFlash.value = withSequence(
      withTiming(1, { duration: 180, easing: Easing.out(Easing.ease) }),
      withTiming(0, { duration: 520, easing: Easing.inOut(Easing.ease) }),
    );
    setReplyPulse(true);
    setTimeout(() => setReplyPulse(false), 1400);
  }, [cardFlash]);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      // Hard guard: once all 11/11 fields are captured, never call the AI again.
      if (isSetupCompleteRef.current) return;

      setLastTranscript(transcript);

      // During the guided intro hello test, acknowledge immediately without an LLM call.
      if (stageRef.current === "intro_mic_guide") {
        const nextQuestion = getFirstMissingQuestion(currentPayload, currencyExplicitlyCaptured);
        const hasAnySaved = Boolean(
          currentPayload.ageRange ||
            currentPayload.employmentStatus ||
            currentPayload.occupation ||
            (currentPayload.monthlyIncome && currentPayload.monthlyIncome > 0),
        );
        const prefix = hasAnySaved
          ? "Welcome back! Let's pick up where you left off."
          : "Nice to hear you! Let's get started — I'll ask one quick question at a time.";
        setStage("active_setup");
        setNemoReply(`${prefix} ${nextQuestion}`);
        setReplyVersion((v) => v + 1);
        cardFlash.value = withSequence(
          withTiming(1, { duration: 180, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 520, easing: Easing.inOut(Easing.ease) }),
        );
        setReplyPulse(true);
        setTimeout(() => setReplyPulse(false), 1600);
        return;
      }

      setIsExtracting(true);
      try {
        const payloadForAi: OnboardingPayload = currencyExplicitlyCaptured
          ? currentPayload
          : (({ currency: _ignored, ...rest }) => rest)(currentPayload);
        const result = await extractOnboardingFromVoice(
          transcript,
          payloadForAi,
          resolvedNoneFields,
        );
        if (
          typeof result.extractedFields.currency === "string" &&
          result.extractedFields.currency
        ) {
          setCurrencyExplicitlyCaptured(true);
        }
        const nextNoneFields = new Set(resolvedNoneFields);
        if (typeof result.extractedFields.currentSavings === "number") {
          nextNoneFields.add("currentSavings");
        }
        if (Array.isArray(result.noneFields) && result.noneFields.length > 0) {
          for (const field of result.noneFields) {
            nextNoneFields.add(field);
          }
        }
        setResolvedNoneFields(Array.from(nextNoneFields));

        const fieldsToApply: OnboardingPayload = { ...result.extractedFields };
        if (
          result.noneFields?.includes("currentSavings") &&
          typeof fieldsToApply.currentSavings !== "number"
        ) {
          fieldsToApply.currentSavings = 0;
        }
        await onApplyExtracted(fieldsToApply);
        setNemoReply(result.replyText);
        setReplyVersion((v) => v + 1);
        cardFlash.value = withSequence(
          withTiming(1, { duration: 180, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 520, easing: Easing.inOut(Easing.ease) }),
        );
        if (result.isCompleteSuggestion) {
          setIsReadyToFinish(true);
        }
        setReplyPulse(true);
        setTimeout(() => setReplyPulse(false), 1600);
      } catch {
        setNemoReply("I didn't quite catch that clearly. Could you say that one more time?");
        setReplyVersion((v) => v + 1);
      } finally {
        setIsExtracting(false);
      }
    },
    [cardFlash, currencyExplicitlyCaptured, currentPayload, onApplyExtracted, resolvedNoneFields],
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
    enabled: micEnabled,
    onTranscript: handleTranscript,
  });

  const mascotState: MascotState = useMemo(() => {
    if (stage === "intro_greet") return "happy";
    if (stage === "intro_mic_guide" && !micEnabled) return replyPulse ? "speaking" : "happy";
    if (isReadyToFinish && isPaused) return "happy";
    if (isPaused) return "sleeping";
    if (status === "error") return "error";
    if (isExtracting || status === "processing") return "thinking";
    if (replyPulse) return isReadyToFinish ? "happy" : "speaking";
    if (status === "speech_detected" || status === "listening") return "listening";
    return "idle";
  }, [isExtracting, isPaused, isReadyToFinish, micEnabled, replyPulse, stage, status]);

  const statusLabel = useMemo(() => {
    if (!micEnabled) return "Tap to talk";
    if (isPaused) return "Paused · Tap to resume";
    if (status === "error") return "Mic error · Tap to retry";
    if (isExtracting || status === "processing") return "Nemo is thinking...";
    if (status === "speech_detected") return "Listening";
    if (status === "listening") return "Listening";
    return "Ready";
  }, [isExtracting, isPaused, micEnabled, status]);

  const handleMicButtonPress = useCallback(() => {
    if (!micEnabled) {
      setMicEnabled(true);
      return;
    }
    if (status === "error") {
      retryListening();
      return;
    }
    togglePause();
  }, [micEnabled, retryListening, status, togglePause]);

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

    const resolvedSet = new Set(resolvedNoneFields);
    const savingsCaptured =
      typeof currentPayload.currentSavings === "number" &&
      (currentPayload.currentSavings > 0 || resolvedSet.has("currentSavings"));
    const expensesNone = resolvedSet.has("monthlyExpenses") && totalExpenses === 0;
    const goalsNone = resolvedSet.has("financialGoals") && goals.length === 0;
    const challengesNone = resolvedSet.has("financialChallenges") && challenges.length === 0;
    const occupationNone = resolvedSet.has("occupation") && !currentPayload.occupation;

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
        value: currentPayload.occupation || (occupationNone ? "None" : null),
        captured: Boolean(currentPayload.occupation || occupationNone),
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
        value: savingsCaptured
          ? `${currencySymbol}${(currentPayload.currentSavings ?? 0).toLocaleString()}`
          : null,
        captured: savingsCaptured,
      },
      {
        key: "monthlyExpenses",
        label: "Monthly Expenses",
        value:
          totalExpenses > 0
            ? `${currencySymbol}${totalExpenses.toLocaleString()}/mo (${expenseEntries.length})`
            : expensesNone
              ? "None"
              : null,
        captured: totalExpenses > 0 || expensesNone,
      },
      {
        key: "financialGoals",
        label: "Financial Goals",
        value: goals.length > 0 ? goals.join(", ") : goalsNone ? "None" : null,
        captured: goals.length > 0 || goalsNone,
      },
      {
        key: "financialChallenges",
        label: "Challenges",
        value: challenges.length > 0 ? challenges.join(", ") : challengesNone ? "None" : null,
        captured: challenges.length > 0 || challengesNone,
      },
    ];
  }, [currencyExplicitlyCaptured, currentPayload, resolvedNoneFields]);

  const capturedCount = useMemo(
    () => checklistItems.filter((item) => item.captured).length,
    [checklistItems],
  );

  useEffect(() => {
    const ratio = checklistItems.length > 0 ? capturedCount / checklistItems.length : 0;
    progressAnim.value = withTiming(ratio, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
  }, [capturedCount, checklistItems.length, progressAnim]);

  const replyCardStyle = useAnimatedStyle(() => ({
    borderColor: cardFlash.value > 0.05 ? "#93C5FD" : "#E5E7EB",
    transform: [{ scale: 1 + cardFlash.value * 0.015 }],
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progressAnim.value * 100)}%`,
  }));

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
  const isSetupComplete = allRequiredReady;

  useEffect(() => {
    isSetupCompleteRef.current = isSetupComplete;
  }, [isSetupComplete]);

  useEffect(() => {
    if (!allRequiredReady || hasAnnouncedCompletionRef.current) return;
    hasAnnouncedCompletionRef.current = true;
    const timer = setTimeout(() => {
      pauseMic();
      setMicEnabled(false);
      setIsReadyToFinish(true);
      setNemoReply(
        "All profile details are captured! Tap Continue below to finish setup (or Upload PDF to import a bank statement).",
      );
      setReplyVersion((v) => v + 1);
      cardFlash.value = withSequence(
        withTiming(1, { duration: 180, easing: Easing.out(Easing.ease) }),
        withTiming(0, { duration: 520, easing: Easing.inOut(Easing.ease) }),
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [allRequiredReady, cardFlash, pauseMic]);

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
        <View
          className={`items-center justify-center ${
            stage === "intro_greet" ? "pt-10 pb-2" : "pt-2"
          }`}
        >
          <Mascot
            size={stage === "intro_greet" ? 210 : 188}
            state={mascotState}
            audioLevel={audioLevel}
            interactive={stage === "intro_greet"}
          />

          {isSetupComplete ? (
            <Animated.View
              entering={FadeInDown.duration(280)}
              className="mt-4 flex-row items-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#DCFCE7] px-4 py-2"
            >
              <Check size={14} color="#059669" />
              <Text className="font-sans text-[13px] font-semibold text-[#065F46]">
                Profile complete · {capturedCount}/{checklistItems.length}
              </Text>
            </Animated.View>
          ) : stage !== "intro_greet" ? (
            <Animated.View entering={FadeInDown.duration(300)} className="mt-4 items-center">
              {stage === "intro_mic_guide" ? (
                <CoachmarkTooltip
                  label={!micEnabled ? "Tap to turn on mic & say hi" : "Say hi, then tap Send"}
                />
              ) : null}

              <View className="flex-row items-center gap-2">
                <View className="relative">
                  <SpotlightPulse active={stage === "intro_mic_guide" && !micEnabled} />
                  <Button
                    variant={!micEnabled ? "primary" : "secondary"}
                    size="sm"
                    onPress={handleMicButtonPress}
                    isDisabled={isExtracting || status === "processing"}
                    className={`h-11 rounded-full px-5 ${
                      !micEnabled
                        ? "bg-[#0047FF]"
                        : isPaused
                          ? "bg-[#F3F4F6]"
                          : "border border-[#E5E7EB] bg-[#F5F5F7]"
                    }`}
                  >
                    {!micEnabled ? (
                      <Mic size={16} color="#FFFFFF" />
                    ) : isExtracting || status === "processing" ? null : isPaused ? (
                      <MicOff size={15} color="#6B7280" />
                    ) : status === "error" ? (
                      <Mic size={15} color="#DC2626" />
                    ) : (
                      <>
                        <View className="h-2.5 w-2.5 rounded-[3px] bg-[#EF4444]" />
                        <ScrollingWaveform
                          audioLevel={audioLevel}
                          active={micEnabled && !isPaused && !isExtracting}
                          barCount={22}
                          height={20}
                          barWidth={2}
                          barGap={2.5}
                          activeColor="#111827"
                          idleColor="#9CA3AF"
                        />
                      </>
                    )}
                    <Button.Label
                      className={`font-sans text-[13px] font-semibold ${
                        !micEnabled ? "text-white" : "text-[#111827]"
                      }`}
                    >
                      {statusLabel}
                    </Button.Label>
                  </Button>
                </View>

                {micEnabled &&
                !isPaused &&
                !isExtracting &&
                (status === "listening" || status === "speech_detected") ? (
                  <View className="relative">
                    <SpotlightPulse active={stage === "intro_mic_guide"} />
                    <Button
                      variant="primary"
                      size="sm"
                      onPress={() => void submitCurrentChunk()}
                      className="h-11 rounded-full bg-[#111827] px-5"
                    >
                      <Button.Label className="font-sans text-[13px] font-semibold text-white">
                        Send
                      </Button.Label>
                    </Button>
                  </View>
                ) : null}
              </View>
            </Animated.View>
          ) : null}
        </View>

        {/* Nemo Text Response */}
        <Animated.View
          style={replyCardStyle}
          className="gap-2 overflow-hidden rounded-3xl border bg-[#F5F5F7] p-5"
        >
          {isExtracting ? (
            <Animated.View
              entering={FadeIn.duration(180)}
              exiting={FadeOutUp.duration(140)}
              className="flex-row items-center gap-2.5 py-1"
            >
              <Spinner size="sm" color="#111827" />
              <Text className="font-sans text-[14px] font-semibold text-[#4B5563]">
                Got it — preparing your next question...
              </Text>
            </Animated.View>
          ) : (
            <Animated.Text
              key={`reply-${replyVersion}`}
              entering={FadeInDown.duration(260).easing(Easing.out(Easing.cubic))}
              exiting={FadeOutUp.duration(150)}
              className="font-sans text-[15px] font-semibold leading-6 text-[#111827]"
            >
              {nemoReply}
            </Animated.Text>
          )}
          {lastTranscript ? (
            <Animated.Text
              key={`transcript-${replyVersion}-${lastTranscript.slice(0, 12)}`}
              entering={FadeIn.duration(220)}
              className="font-sans text-[12px] italic text-[#6B7280]"
            >
              You said: &ldquo;{lastTranscript}&rdquo;
            </Animated.Text>
          ) : null}
        </Animated.View>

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

        {/* Live Extracted Profile Checklist — revealed only once active setup starts */}
        {stage === "active_setup" ? (
          <Animated.View
            entering={FadeInDown.duration(360).easing(Easing.out(Easing.cubic))}
            className="gap-3 rounded-3xl bg-[#F5F5F7] p-5"
          >
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-[15px] font-bold text-[#111827]">
                Captured Profile
              </Text>
              <Chip size="sm" variant="soft" className="rounded-full bg-white px-2.5">
                <Chip.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                  {capturedCount}/{checklistItems.length}
                </Chip.Label>
              </Chip>
            </View>

            <View className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
              <Animated.View
                style={progressBarStyle}
                className="h-full rounded-full bg-[#10B981]"
              />
            </View>

            <View className="flex-row flex-wrap gap-2">
              {checklistItems.map((item) => (
                <ChecklistTile
                  key={item.key}
                  label={item.label}
                  value={item.value}
                  captured={item.captured}
                />
              ))}
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      {/* Bottom Action Bar */}
      {stage === "intro_greet" ? (
        <Animated.View entering={FadeInDown.duration(280)} className="bg-white px-5 pt-2 pb-4">
          <Button
            variant="primary"
            size="lg"
            onPress={handleAdvanceToMicGuide}
            className="h-[52px] w-full rounded-full bg-[#111827]"
          >
            <Button.Label className="font-sans text-[15px] font-semibold text-white">
              Let&apos;s talk
            </Button.Label>
          </Button>
        </Animated.View>
      ) : stage === "intro_mic_guide" ? null : (
        <Animated.View entering={FadeInDown.duration(320)} className="bg-white px-5 pt-2 pb-4">
          {isSetupComplete ? (
            <View className="flex-row justify-end pr-2">
              <CoachmarkTooltip label="Tap Continue to finish" />
            </View>
          ) : null}
          <View className="flex-row items-center gap-3">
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

            <View className="relative flex-[1.6]">
              <SpotlightPulse active={isSetupComplete && !isSaving} />
              <Button
                variant="primary"
                size="lg"
                onPress={() => void onFinish()}
                isDisabled={isSaving || !canContinue}
                className={`h-[52px] w-full rounded-full px-5 ${
                  isSetupComplete ? "bg-[#0047FF]" : "bg-[#111827]"
                } ${!canContinue ? "opacity-40" : ""}`}
              >
                <Button.Label
                  numberOfLines={1}
                  className="font-sans text-[14px] font-semibold text-white"
                >
                  {isSaving ? "Saving..." : "Continue"}
                </Button.Label>
              </Button>
            </View>
          </View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

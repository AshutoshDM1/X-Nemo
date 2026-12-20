import { Button, Chip, Spinner } from "heroui-native";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FileText, Mic, MicOff, Pen } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { extractOnboardingFromVoice, type OnboardingPayload } from "../api/finance.api";
import { useHandsFreeVoice } from "../hooks/use-hands-free-voice";

type VoiceOnboardingViewProps = {
  currentPayload: OnboardingPayload;
  isSaving: boolean;
  isEditMode: boolean;
  onApplyExtracted: (extracted: OnboardingPayload) => Promise<void>;
  onSwitchToManual: () => void;
  onUploadStatement: () => void;
  onFinish: () => Promise<void>;
  onCloseEdit: () => void;
};

const INITIAL_NEMO_MESSAGE =
  "Hi! I'm listening. Tell me a bit about yourself — your job, monthly income, main expenses, and what you'd like to save for.";

export function VoiceOnboardingView({
  currentPayload,
  isSaving,
  isEditMode,
  onApplyExtracted,
  onSwitchToManual,
  onUploadStatement,
  onFinish,
  onCloseEdit,
}: VoiceOnboardingViewProps) {
  const [nemoReply, setNemoReply] = useState(INITIAL_NEMO_MESSAGE);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isReadyToFinish, setIsReadyToFinish] = useState(false);
  const [replyPulse, setReplyPulse] = useState(false);

  const handleTranscript = useCallback(
    async (transcript: string) => {
      setLastTranscript(transcript);
      setIsExtracting(true);
      try {
        const result = await extractOnboardingFromVoice(transcript, currentPayload);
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
    [currentPayload, onApplyExtracted],
  );

  const {
    status,
    isPaused,
    audioLevel,
    hasMetering,
    voiceError,
    togglePause,
    retryListening,
    submitCurrentChunk,
  } = useHandsFreeVoice({
    enabled: !isSaving,
    onTranscript: handleTranscript,
  });

  const mascotState: MascotState = useMemo(() => {
    if (status === "error") return "error";
    if (isExtracting || status === "processing") return "thinking";
    if (replyPulse) return isReadyToFinish ? "happy" : "speaking";
    if (status === "speech_detected" || status === "listening") return "listening";
    return "idle";
  }, [isExtracting, isReadyToFinish, replyPulse, status]);

  const statusLabel = useMemo(() => {
    if (status === "error") return "Microphone unavailable";
    if (isExtracting || status === "processing") return "Nemo is updating your profile...";
    if (isPaused) return "Mic paused";
    if (status === "speech_detected") return "Listening to you...";
    if (status === "listening") return "Mic open — speak anytime";
    return "Ready";
  }, [isExtracting, isPaused, status]);

  const capturedEntries = useMemo(() => {
    const items: { label: string; value: string }[] = [];
    const currency = currentPayload.currency || "USD";

    if (currentPayload.ageRange) items.push({ label: "Age", value: currentPayload.ageRange });
    if (currentPayload.employmentStatus) {
      items.push({ label: "Employment", value: currentPayload.employmentStatus });
    }
    if (currentPayload.occupation) {
      items.push({ label: "Occupation", value: currentPayload.occupation });
    }
    if (currentPayload.monthlyIncome && currentPayload.monthlyIncome > 0) {
      items.push({
        label: "Income",
        value: `${currency} ${currentPayload.monthlyIncome.toLocaleString()}${
          currentPayload.payFrequency ? ` / ${currentPayload.payFrequency}` : ""
        }`,
      });
    }
    if (currentPayload.primaryIncomeSource) {
      items.push({ label: "Source", value: currentPayload.primaryIncomeSource });
    }
    if (currentPayload.currentSavings && currentPayload.currentSavings > 0) {
      items.push({
        label: "Savings",
        value: `${currency} ${currentPayload.currentSavings.toLocaleString()}`,
      });
    }
    if (currentPayload.existingDebt && currentPayload.existingDebt > 0) {
      items.push({
        label: "Debt",
        value: `${currency} ${currentPayload.existingDebt.toLocaleString()}`,
      });
    }

    const expenses = currentPayload.monthlyExpenses ?? {};
    for (const [key, amount] of Object.entries(expenses)) {
      if (typeof amount === "number" && amount > 0) {
        items.push({
          label: key.charAt(0).toUpperCase() + key.slice(1),
          value: `${currency} ${amount.toLocaleString()}/mo`,
        });
      }
    }

    return items;
  }, [currentPayload]);

  const goals = currentPayload.financialGoals ?? [];
  const challenges = currentPayload.financialChallenges ?? [];
  const hasAnyExtracted = capturedEntries.length > 0 || goals.length > 0 || challenges.length > 0;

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

          {isEditMode ? (
            <Button
              variant="secondary"
              size="sm"
              onPress={onCloseEdit}
              className="h-9 rounded-full bg-[#F3F4F6] px-3.5"
            >
              <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                Close
              </Button.Label>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onPress={() => void onFinish()}
              isDisabled={isSaving}
              className="h-9 rounded-full px-3"
            >
              <Button.Label className="font-sans text-[12px] font-semibold text-[#6B7280]">
                Skip
              </Button.Label>
            </Button>
          )}
        </View>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Centered Mascot Stage */}
        <View className="items-center justify-center pt-2">
          <Mascot size={188} state={mascotState} audioLevel={audioLevel} interactive={false} />

          <View className="mt-3 flex-row items-center gap-2 rounded-full bg-[#F5F5F7] px-3.5 py-1.5">
            {isExtracting || status === "processing" ? (
              <Spinner size="sm" color="#111827" />
            ) : isPaused ? (
              <MicOff size={14} color="#6B7280" />
            ) : (
              <Mic size={14} color={status === "speech_detected" ? "#111827" : "#6B7280"} />
            )}
            <Text className="font-sans text-[12px] font-semibold text-[#111827]">
              {statusLabel}
            </Text>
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

        {/* Mic Controls */}
        <View className="flex-row items-center justify-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onPress={togglePause}
            isDisabled={isExtracting || status === "processing"}
            className="h-10 rounded-full bg-[#F3F4F6] px-4"
          >
            {isPaused ? <Mic size={15} color="#111827" /> : <MicOff size={15} color="#111827" />}
            <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
              {isPaused ? "Resume Mic" : "Pause Mic"}
            </Button.Label>
          </Button>

          {!hasMetering && !isPaused && (status === "listening" || status === "speech_detected") ? (
            <Button
              variant="primary"
              size="sm"
              onPress={() => void submitCurrentChunk()}
              className="h-10 rounded-full bg-[#111827] px-4"
            >
              <Button.Label className="font-sans text-[13px] font-semibold text-white">
                Send Speech
              </Button.Label>
            </Button>
          ) : null}
        </View>

        {/* Live Extracted Output */}
        {hasAnyExtracted ? (
          <View className="gap-3.5 rounded-3xl bg-[#F5F5F7] p-5">
            <Text className="font-sans text-[14px] font-bold text-[#111827]">Captured Profile</Text>

            {capturedEntries.length > 0 ? (
              <View className="flex-row flex-wrap gap-2">
                {capturedEntries.map((entry) => (
                  <View
                    key={`${entry.label}-${entry.value}`}
                    className="rounded-2xl bg-white px-3 py-2"
                  >
                    <Text className="font-sans text-[10.5px] font-medium text-[#6B7280]">
                      {entry.label}
                    </Text>
                    <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                      {entry.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {goals.length > 0 ? (
              <View className="gap-1.5">
                <Text className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Goals
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {goals.map((g) => (
                    <Chip key={g} size="sm" variant="soft" className="rounded-full bg-white px-2.5">
                      <Chip.Label className="font-sans text-[12px] font-medium text-[#111827]">
                        {g}
                      </Chip.Label>
                    </Chip>
                  ))}
                </View>
              </View>
            ) : null}

            {challenges.length > 0 ? (
              <View className="gap-1.5">
                <Text className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Challenges
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {challenges.map((c) => (
                    <Chip key={c} size="sm" variant="soft" className="rounded-full bg-white px-2.5">
                      <Chip.Label className="font-sans text-[12px] font-medium text-[#111827]">
                        {c}
                      </Chip.Label>
                    </Chip>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="flex-row items-center gap-2.5 bg-white px-5 pt-2 pb-4">
        <Button
          variant="secondary"
          size="lg"
          onPress={onUploadStatement}
          isDisabled={isSaving}
          className="h-[52px] flex-1 rounded-full bg-[#F3F4F6]"
        >
          <FileText size={16} color="#111827" />
          <Button.Label
            numberOfLines={1}
            className="font-sans text-[13px] font-semibold text-[#111827]"
          >
            Upload PDF
          </Button.Label>
        </Button>

        <Button
          variant="primary"
          size="lg"
          onPress={() => void onFinish()}
          isDisabled={isSaving}
          className="h-[52px] flex-[2] rounded-full bg-[#111827]"
        >
          <Button.Label
            numberOfLines={1}
            className="font-sans text-[14px] font-semibold text-white"
          >
            {isSaving ? "Saving..." : isReadyToFinish ? "Finish Setup" : "Save & Continue"}
          </Button.Label>
        </Button>
      </View>
    </SafeAreaView>
  );
}

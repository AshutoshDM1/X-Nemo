import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Button, Card, Chip, Input, PressableFeedback, Separator, Spinner } from "heroui-native";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import {
  ArrowLeft,
  Calendar,
  ChartBarTrendUp,
  ChevronRight,
  DollarCircle,
  FileText,
  Mic,
  Plus,
  Shield,
  Trash9,
  User,
} from "reicon-react-native";
import { useAuth } from "@/modules/auth";
import { getCurrencySymbol } from "@/modules/transactions/utils/formatters";
import type {
  AdditionalIncomeSource,
  ExpenseCategoryKey,
  FinancialProfile,
  InitialSavingsGoal,
  MonthlyExpensesMap,
  OnboardingPayload,
} from "../api/finance.api";
import { VoiceOnboardingView } from "../components/voice-onboarding-view";
import { useOnboardingStore } from "../store/onboarding.store";

const TOTAL_STEPS = 5;

const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55+"] as const;
const EMPLOYMENT_STATUSES = [
  "Employed",
  "Self-Employed",
  "Student",
  "Freelancer",
  "Unemployed",
  "Retired",
] as const;

const PAY_FREQUENCIES = [
  { id: "monthly", label: "Monthly" },
  { id: "biweekly", label: "Bi-weekly" },
  { id: "weekly", label: "Weekly" },
  { id: "annual", label: "Annual" },
] as const;

const INCOME_SOURCES = ["Salary", "Freelance", "Business", "Investments", "Other"] as const;

const CURRENCY_OPTIONS = [
  { code: "USD", label: "USD ($)" },
  { code: "INR", label: "INR (₹)" },
  { code: "EUR", label: "EUR (€)" },
  { code: "GBP", label: "GBP (£)" },
  { code: "CAD", label: "CAD ($)" },
  { code: "AUD", label: "AUD ($)" },
] as const;

const EXPENSE_CATEGORIES: { key: ExpenseCategoryKey; label: string; placeholder: string }[] = [
  { key: "housing", label: "Rent or Housing", placeholder: "1200" },
  { key: "groceries", label: "Groceries", placeholder: "400" },
  { key: "transportation", label: "Transportation", placeholder: "150" },
  { key: "utilities", label: "Utilities & Bills", placeholder: "180" },
  { key: "shopping", label: "Shopping", placeholder: "200" },
  { key: "entertainment", label: "Entertainment", placeholder: "100" },
  { key: "subscriptions", label: "Subscriptions", placeholder: "45" },
  { key: "healthcare", label: "Healthcare", placeholder: "80" },
  { key: "other", label: "Other Regular Expenses", placeholder: "100" },
];

const FINANCIAL_GOALS = [
  "Build savings",
  "Reduce unnecessary spending",
  "Manage monthly expenses",
  "Reduce debt",
  "Save for a major purchase",
  "Improve overall financial wellness",
] as const;

const FINANCIAL_CHALLENGES = [
  "Difficulty saving money",
  "Spending more than planned",
  "Not knowing how to allocate a paycheck",
  "Difficulty managing expenses",
  "Not having a clear financial plan",
] as const;

const STEP_META: Record<
  number,
  { title: string; subtitle: string; badgeBg: string; icon: ReactNode }
> = {
  1: {
    title: "Tell Nemo about you",
    subtitle: "A few quick details help tailor your financial plan.",
    badgeBg: "bg-[#F3BAFF]",
    icon: <User size={20} color="#111827" />,
  },
  2: {
    title: "Your income & pay cycle",
    subtitle: "Share how much you earn and how often you get paid.",
    badgeBg: "bg-[#FEF09C]",
    icon: <DollarCircle size={20} color="#111827" />,
  },
  3: {
    title: "Monthly expenses",
    subtitle: "Rough estimates are great — refine them anytime.",
    badgeBg: "bg-[#BFE3FF]",
    icon: <Calendar size={20} color="#111827" />,
  },
  4: {
    title: "Savings & commitments",
    subtitle: "Capture your current cushion and any debt.",
    badgeBg: "bg-[#B3F7D0]",
    icon: <Shield size={20} color="#111827" />,
  },
  5: {
    title: "Goals & challenges",
    subtitle: "What would you like Nemo to help you achieve first?",
    badgeBg: "bg-[#F3BAFF]",
    icon: <ChartBarTrendUp size={20} color="#111827" />,
  },
};

function parseAmount(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function toInputString(num: number | undefined | null): string {
  return num && num > 0 ? String(num) : "";
}

function buildInitialExpenses(
  monthlyExpenses?: MonthlyExpensesMap | null,
): Record<ExpenseCategoryKey, string> {
  const nextExpenses: Record<ExpenseCategoryKey, string> = {
    housing: "",
    groceries: "",
    transportation: "",
    utilities: "",
    shopping: "",
    entertainment: "",
    subscriptions: "",
    healthcare: "",
    other: "",
  };
  for (const { key } of EXPENSE_CATEGORIES) {
    nextExpenses[key] = toInputString(monthlyExpenses?.[key]);
  }
  return nextExpenses;
}

export function OnboardingScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const isEditMode = edit === "true";
  const { profile, isLoading, loadProfile } = useOnboardingStore();

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (isLoading && !profile) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <Spinner size="lg" />
        <Text className="font-sans mt-3 text-[14px] text-[#6B7280]">
          Loading your financial profile...
        </Text>
      </SafeAreaView>
    );
  }

  return <OnboardingForm key={profile?.id ?? "draft"} profile={profile} isEditMode={isEditMode} />;
}

function OnboardingForm({
  profile,
  isEditMode,
}: {
  profile: FinancialProfile | null;
  isEditMode: boolean;
}) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { isSaving, saveStep, finishOnboarding, reset } = useOnboardingStore();

  const [mode, setMode] = useState<"voice" | "manual">(() => (isEditMode ? "manual" : "voice"));
  const [step, setStep] = useState(() =>
    isEditMode ? 1 : Math.min(Math.max(profile?.onboardingStep || 1, 1), TOTAL_STEPS),
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currency, setCurrency] = useState(profile?.currency || "USD");
  const currencySymbol = getCurrencySymbol(currency);

  // Step 1
  const [ageRange, setAgeRange] = useState<string | null>(profile?.ageRange ?? null);
  const [employmentStatus, setEmploymentStatus] = useState<string | null>(
    profile?.employmentStatus ?? null,
  );
  const [occupation, setOccupation] = useState(profile?.occupation ?? "");

  // Step 2
  const [payFrequency, setPayFrequency] = useState(profile?.payFrequency || "monthly");
  const [primaryIncomeSource, setPrimaryIncomeSource] = useState<string>(
    profile?.primaryIncomeSource || "Salary",
  );
  const [monthlyIncomeText, setMonthlyIncomeText] = useState(() =>
    toInputString(profile?.monthlyIncome),
  );
  const [additionalSources, setAdditionalSources] = useState<AdditionalIncomeSource[]>(
    profile?.additionalIncomeSources ?? [],
  );
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceAmount, setNewSourceAmount] = useState("");

  // Step 3
  const [expenseInputs, setExpenseInputs] = useState<Record<ExpenseCategoryKey, string>>(() =>
    buildInitialExpenses(profile?.monthlyExpenses),
  );

  // Step 4
  const [currentSavingsText, setCurrentSavingsText] = useState(() =>
    toInputString(profile?.currentSavings),
  );
  const [existingDebtText, setExistingDebtText] = useState(() =>
    toInputString(profile?.existingDebt),
  );
  const [monthlyDebtRepaymentText, setMonthlyDebtRepaymentText] = useState(() =>
    toInputString(profile?.monthlyDebtRepayment),
  );
  const [otherCommitmentsText, setOtherCommitmentsText] = useState(() =>
    toInputString(profile?.otherCommitments),
  );

  // Step 5
  const [financialGoals, setFinancialGoals] = useState<string[]>(profile?.financialGoals ?? []);
  const [financialChallenges, setFinancialChallenges] = useState<string[]>(
    profile?.financialChallenges ?? [],
  );
  const [overallMonthlyBudget, setOverallMonthlyBudget] = useState<number | null>(
    () => profile?.overallMonthlyBudget ?? null,
  );
  const [initialSavingsGoal, setInitialSavingsGoal] = useState<InitialSavingsGoal | null>(
    () => profile?.initialSavingsGoal ?? null,
  );
  const [resolvedFields, setResolvedFields] = useState<Record<string, boolean>>(
    () => profile?.resolvedFields ?? {},
  );

  const totalMonthlyExpenses = useMemo(
    () =>
      EXPENSE_CATEGORIES.reduce((sum, cat) => sum + parseAmount(expenseInputs[cat.key] ?? ""), 0),
    [expenseInputs],
  );

  const buildPayload = (nextStep: number): OnboardingPayload => {
    const monthlyExpenses: MonthlyExpensesMap = {};
    for (const { key } of EXPENSE_CATEGORIES) {
      const val = parseAmount(expenseInputs[key] ?? "");
      if (val > 0) {
        monthlyExpenses[key] = val;
      }
    }

    return {
      ageRange,
      employmentStatus,
      occupation: occupation.trim() || null,
      currency,
      monthlyIncome: parseAmount(monthlyIncomeText),
      primaryIncomeSource: primaryIncomeSource || null,
      additionalIncomeSources: additionalSources,
      payFrequency,
      monthlyExpenses,
      currentSavings: parseAmount(currentSavingsText),
      existingDebt: parseAmount(existingDebtText),
      monthlyDebtRepayment: parseAmount(monthlyDebtRepaymentText),
      otherCommitments: parseAmount(otherCommitmentsText),
      financialGoals,
      financialChallenges,
      resolvedFields,
      ...(typeof overallMonthlyBudget === "number" && overallMonthlyBudget > 0
        ? { overallMonthlyBudget }
        : {}),
      ...(initialSavingsGoal ? { initialSavingsGoal } : {}),
      onboardingStep: nextStep,
    };
  };

  const handleNext = async () => {
    setErrorMsg(null);
    const nextStep = Math.min(step + 1, TOTAL_STEPS);
    try {
      await saveStep(buildPayload(nextStep));
      setStep(nextStep);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save progress.");
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    if (step > 1) {
      setStep((s) => s - 1);
      return;
    }
    if (isEditMode && router.canGoBack()) {
      router.back();
    }
  };

  const handleFinish = async () => {
    setErrorMsg(null);
    try {
      await finishOnboarding(buildPayload(TOTAL_STEPS));
      router.replace("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not complete onboarding.");
    }
  };

  const handleLogout = async () => {
    await signOut();
    reset();
    router.replace("/");
  };

  const handleApplyVoiceExtracted = async (extracted: OnboardingPayload) => {
    const nextAgeRange = extracted.ageRange ?? ageRange;
    const nextEmploymentStatus = extracted.employmentStatus ?? employmentStatus;
    const nextOccupation =
      typeof extracted.occupation === "string" ? extracted.occupation : occupation;
    const nextCurrency = extracted.currency ?? currency;
    const nextPayFrequency = extracted.payFrequency ?? payFrequency;
    const nextPrimaryIncomeSource = extracted.primaryIncomeSource ?? primaryIncomeSource;
    const nextMonthlyIncome =
      typeof extracted.monthlyIncome === "number"
        ? extracted.monthlyIncome
        : parseAmount(monthlyIncomeText);
    const nextCurrentSavings =
      typeof extracted.currentSavings === "number"
        ? extracted.currentSavings
        : parseAmount(currentSavingsText);
    const nextExistingDebt =
      typeof extracted.existingDebt === "number"
        ? extracted.existingDebt
        : parseAmount(existingDebtText);
    const nextMonthlyDebtRepayment =
      typeof extracted.monthlyDebtRepayment === "number"
        ? extracted.monthlyDebtRepayment
        : parseAmount(monthlyDebtRepaymentText);
    const nextOtherCommitments =
      typeof extracted.otherCommitments === "number"
        ? extracted.otherCommitments
        : parseAmount(otherCommitmentsText);

    const nextExpenseInputs = { ...expenseInputs };
    if (extracted.monthlyExpenses) {
      for (const { key } of EXPENSE_CATEGORIES) {
        const val = extracted.monthlyExpenses[key];
        if (typeof val === "number" && val >= 0) {
          nextExpenseInputs[key] = val > 0 ? String(val) : "";
        }
      }
    }

    const nextGoals = extracted.financialGoals?.length
      ? Array.from(new Set([...financialGoals, ...extracted.financialGoals]))
      : financialGoals;
    const nextChallenges = extracted.financialChallenges?.length
      ? Array.from(new Set([...financialChallenges, ...extracted.financialChallenges]))
      : financialChallenges;

    setAgeRange(nextAgeRange);
    setEmploymentStatus(nextEmploymentStatus);
    setOccupation(nextOccupation);
    setCurrency(nextCurrency);
    setPayFrequency(nextPayFrequency);
    setPrimaryIncomeSource(nextPrimaryIncomeSource);
    if (typeof extracted.monthlyIncome === "number") {
      setMonthlyIncomeText(toInputString(extracted.monthlyIncome));
    }
    if (typeof extracted.currentSavings === "number") {
      setCurrentSavingsText(toInputString(extracted.currentSavings));
    }
    if (typeof extracted.existingDebt === "number") {
      setExistingDebtText(toInputString(extracted.existingDebt));
    }
    if (typeof extracted.monthlyDebtRepayment === "number") {
      setMonthlyDebtRepaymentText(toInputString(extracted.monthlyDebtRepayment));
    }
    if (typeof extracted.otherCommitments === "number") {
      setOtherCommitmentsText(toInputString(extracted.otherCommitments));
    }
    setExpenseInputs(nextExpenseInputs);
    setFinancialGoals(nextGoals);
    setFinancialChallenges(nextChallenges);
    if (typeof extracted.overallMonthlyBudget === "number" && extracted.overallMonthlyBudget > 0) {
      setOverallMonthlyBudget(extracted.overallMonthlyBudget);
    }
    if (extracted.initialSavingsGoal && extracted.initialSavingsGoal.targetAmount > 0) {
      setInitialSavingsGoal(extracted.initialSavingsGoal);
    }
    if (extracted.resolvedFields) {
      setResolvedFields((prev) => ({ ...prev, ...extracted.resolvedFields }));
    }

    const monthlyExpenses: MonthlyExpensesMap = {};
    for (const { key } of EXPENSE_CATEGORIES) {
      const val = parseAmount(nextExpenseInputs[key] ?? "");
      if (val > 0) monthlyExpenses[key] = val;
    }

    await saveStep({
      ageRange: nextAgeRange,
      employmentStatus: nextEmploymentStatus,
      occupation: nextOccupation.trim() || null,
      currency: nextCurrency,
      monthlyIncome: nextMonthlyIncome,
      primaryIncomeSource: nextPrimaryIncomeSource || null,
      additionalIncomeSources: additionalSources,
      payFrequency: nextPayFrequency,
      monthlyExpenses,
      currentSavings: nextCurrentSavings,
      existingDebt: nextExistingDebt,
      monthlyDebtRepayment: nextMonthlyDebtRepayment,
      otherCommitments: nextOtherCommitments,
      financialGoals: nextGoals,
      financialChallenges: nextChallenges,
      onboardingStep: step,
    });
  };

  const toggleSelection = (list: string[], value: string, setter: (next: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleAddExtraSource = () => {
    const name = newSourceName.trim();
    const amount = parseAmount(newSourceAmount);
    if (!name || amount <= 0) return;
    setAdditionalSources((prev) => [...prev, { source: name, amount }]);
    setNewSourceName("");
    setNewSourceAmount("");
  };

  const meta = STEP_META[step] ?? STEP_META[1];

  if (mode === "voice") {
    return (
      <VoiceOnboardingView
        currentPayload={buildPayload(step)}
        isSaving={isSaving}
        isEditMode={isEditMode}
        errorMsg={errorMsg}
        onApplyExtracted={handleApplyVoiceExtracted}
        onSwitchToManual={() => setMode("manual")}
        onUploadStatement={() => router.push("/onboarding/statement" as Href)}
        onFinish={handleFinish}
        onCloseEdit={() => router.replace("/dashboard")}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Top Bar & Progress */}
        <View className="bg-white px-5 pt-2 pb-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3">
              {step > 1 || isEditMode ? (
                <Button
                  isIconOnly
                  variant="secondary"
                  size="sm"
                  onPress={handleBack}
                  isDisabled={isSaving}
                  accessibilityLabel="Previous step"
                  className="h-10 w-10 rounded-full bg-[#F3F4F6]"
                >
                  <ArrowLeft size={18} color="#111827" />
                </Button>
              ) : null}

              <View>
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Step {step} of {TOTAL_STEPS}
                </Text>
                <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
                  Setup Profile
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onPress={() => setMode("voice")}
                isDisabled={isSaving}
                className="h-9 rounded-full bg-[#F3F4F6] px-3.5"
              >
                <Mic size={14} color="#111827" />
                <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                  Voice
                </Button.Label>
              </Button>

              {isEditMode ? (
                <Button
                  isIconOnly
                  variant="primary"
                  size="sm"
                  onPress={() => router.replace("/(tabs)/dashboard")}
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
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() => void handleFinish()}
                  isDisabled={isSaving}
                  className="h-9 rounded-full px-3"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#6B7280]">
                    Skip for now
                  </Button.Label>
                </Button>
              )}
            </View>
          </View>

          <View className="mt-3 flex-row gap-1.5">
            {Array.from({ length: TOTAL_STEPS }, (_, idx) => {
              const active = idx + 1 <= step;
              return (
                <View
                  key={`progress-${idx + 1}`}
                  className={`h-1.5 flex-1 rounded-full ${
                    active ? "bg-[#111827]" : "bg-[#E5E7EB]"
                  }`}
                />
              );
            })}
          </View>
        </View>

        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ gap: 16, paddingTop: 4, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Step Overview Card */}
          <View className="flex-row items-center gap-3.5 rounded-3xl bg-[#F5F5F7] p-5">
            <View className={`h-12 w-12 items-center justify-center rounded-2xl ${meta.badgeBg}`}>
              {meta.icon}
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-sans text-[17px] font-bold text-[#111827]">{meta.title}</Text>
              <Text className="font-sans text-[13px] leading-5 text-[#4B5563]">
                {meta.subtitle}
              </Text>
            </View>
          </View>

          {errorMsg ? (
            <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
              <Text className="font-sans text-[13px] font-medium text-[#DC2626]">{errorMsg}</Text>
            </View>
          ) : null}

          {/* STEP 1: PERSONAL INFO */}
          {step === 1 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-4 p-5">
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    Account Name
                  </Text>
                  <Text className="font-sans text-[14px] font-bold text-[#111827]">
                    {user?.name || "Nemo User"}
                  </Text>
                </View>

                <Separator className="bg-[#E5E7EB]" />

                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Age Range
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {AGE_RANGES.map((item) => {
                      const selected = ageRange === item;
                      return (
                        <Chip
                          key={item}
                          size="md"
                          variant={selected ? "primary" : "soft"}
                          onPress={() => setAgeRange(item)}
                          className={`rounded-full px-3.5 py-1.5 ${
                            selected ? "bg-[#111827]" : "bg-white"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[13px] font-semibold ${
                              selected ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {item}
                          </Chip.Label>
                        </Chip>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Employment Status
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {EMPLOYMENT_STATUSES.map((status) => {
                      const selected = employmentStatus === status;
                      return (
                        <Chip
                          key={status}
                          size="md"
                          variant={selected ? "primary" : "soft"}
                          onPress={() => setEmploymentStatus(status)}
                          className={`rounded-full px-3.5 py-1.5 ${
                            selected ? "bg-[#111827]" : "bg-white"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[13px] font-semibold ${
                              selected ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {status}
                          </Chip.Label>
                        </Chip>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Occupation (Optional)
                  </Text>
                  <Input
                    value={occupation}
                    onChangeText={setOccupation}
                    placeholder="e.g. Software Engineer, Designer, Student"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>
              </Card.Body>
            </Card>
          ) : null}

          {/* STEP 2: INCOME */}
          {step === 2 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-4 p-5">
                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Default Currency
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {CURRENCY_OPTIONS.map((opt) => {
                      const selected = currency === opt.code;
                      return (
                        <Chip
                          key={opt.code}
                          size="md"
                          variant={selected ? "primary" : "soft"}
                          onPress={() => setCurrency(opt.code)}
                          className={`rounded-full px-3.5 py-1.5 ${
                            selected ? "bg-[#111827]" : "bg-white"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[13px] font-semibold ${
                              selected ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {opt.label}
                          </Chip.Label>
                        </Chip>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Monthly Income ({currency} {currencySymbol})
                  </Text>
                  <Input
                    value={monthlyIncomeText}
                    onChangeText={setMonthlyIncomeText}
                    keyboardType="numeric"
                    placeholder="e.g. 4500"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[15px] font-semibold text-[#111827]"
                  />
                </View>

                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Pay Frequency
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {PAY_FREQUENCIES.map((freq) => {
                      const selected = payFrequency === freq.id;
                      return (
                        <Chip
                          key={freq.id}
                          size="md"
                          variant={selected ? "primary" : "soft"}
                          onPress={() => setPayFrequency(freq.id)}
                          className={`rounded-full px-3.5 py-1.5 ${
                            selected ? "bg-[#111827]" : "bg-white"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[13px] font-semibold ${
                              selected ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {freq.label}
                          </Chip.Label>
                        </Chip>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Primary Income Source
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {INCOME_SOURCES.map((src) => {
                      const selected = primaryIncomeSource === src;
                      return (
                        <Chip
                          key={src}
                          size="md"
                          variant={selected ? "primary" : "soft"}
                          onPress={() => setPrimaryIncomeSource(src)}
                          className={`rounded-full px-3.5 py-1.5 ${
                            selected ? "bg-[#111827]" : "bg-white"
                          }`}
                        >
                          <Chip.Label
                            className={`font-sans text-[13px] font-semibold ${
                              selected ? "text-white" : "text-[#374151]"
                            }`}
                          >
                            {src}
                          </Chip.Label>
                        </Chip>
                      );
                    })}
                  </View>
                </View>

                <Separator className="bg-[#E5E7EB]" />

                <View className="gap-2.5">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Additional Income Sources (Optional)
                  </Text>
                  {additionalSources.map((item, idx) => (
                    <View
                      key={`${item.source}-${idx}`}
                      className="flex-row items-center justify-between rounded-2xl bg-white px-3.5 py-2.5"
                    >
                      <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                        {item.source} · {currencySymbol}
                        {item.amount.toLocaleString()}
                      </Text>
                      <Button
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        onPress={() =>
                          setAdditionalSources((prev) => prev.filter((_, i) => i !== idx))
                        }
                        accessibilityLabel={`Remove ${item.source}`}
                        className="h-8 w-8 rounded-full"
                      >
                        <Trash9 size={16} color="#DC2626" />
                      </Button>
                    </View>
                  ))}

                  <View className="flex-row items-center gap-2">
                    <Input
                      value={newSourceName}
                      onChangeText={setNewSourceName}
                      placeholder="Source (e.g. Side gig)"
                      className="h-10 flex-1 rounded-2xl border border-[#E5E7EB] bg-white px-3 font-sans text-[13px] text-[#111827]"
                    />
                    <Input
                      value={newSourceAmount}
                      onChangeText={setNewSourceAmount}
                      keyboardType="numeric"
                      placeholder={currencySymbol}
                      className="h-10 w-24 rounded-2xl border border-[#E5E7EB] bg-white px-3 font-sans text-[13px] text-[#111827]"
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      variant="primary"
                      onPress={handleAddExtraSource}
                      accessibilityLabel="Add income source"
                      className="h-10 w-10 rounded-full bg-[#111827]"
                    >
                      <Plus size={16} color="#FFFFFF" />
                    </Button>
                  </View>
                </View>
              </Card.Body>
            </Card>
          ) : null}

          {/* STEP 3: MONTHLY EXPENSES */}
          {step === 3 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-3.5 p-5">
                <View className="flex-row items-center justify-between rounded-2xl bg-white px-4 py-3">
                  <Text className="font-sans text-[13px] font-medium text-[#6B7280]">
                    Estimated Monthly Total
                  </Text>
                  <Text className="font-sans text-[18px] font-bold text-[#111827]">
                    {currencySymbol}
                    {totalMonthlyExpenses.toLocaleString()}
                  </Text>
                </View>

                {EXPENSE_CATEGORIES.map((cat) => (
                  <View key={cat.key} className="flex-row items-center justify-between gap-3">
                    <Text className="font-sans flex-1 text-[14px] font-medium text-[#111827]">
                      {cat.label}
                    </Text>
                    <Input
                      value={expenseInputs[cat.key]}
                      onChangeText={(val) =>
                        setExpenseInputs((prev) => ({ ...prev, [cat.key]: val }))
                      }
                      keyboardType="numeric"
                      placeholder={cat.placeholder}
                      className="h-10 w-28 rounded-2xl border border-[#E5E7EB] bg-white px-3 text-right font-sans text-[14px] font-semibold text-[#111827]"
                    />
                  </View>
                ))}
              </Card.Body>
            </Card>
          ) : null}

          {/* STEP 4: SAVINGS & DEBT */}
          {step === 4 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-4 p-5">
                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Current Savings ({currencySymbol})
                  </Text>
                  <Input
                    value={currentSavingsText}
                    onChangeText={setCurrentSavingsText}
                    keyboardType="numeric"
                    placeholder="e.g. 5000"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Existing Total Debt ({currencySymbol})
                  </Text>
                  <Input
                    value={existingDebtText}
                    onChangeText={setExistingDebtText}
                    keyboardType="numeric"
                    placeholder="e.g. 2500 (0 if none)"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Monthly Debt Repayments ({currencySymbol})
                  </Text>
                  <Input
                    value={monthlyDebtRepaymentText}
                    onChangeText={setMonthlyDebtRepaymentText}
                    keyboardType="numeric"
                    placeholder="e.g. 250"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                    Other Regular Commitments ({currencySymbol}/mo)
                  </Text>
                  <Input
                    value={otherCommitmentsText}
                    onChangeText={setOtherCommitmentsText}
                    keyboardType="numeric"
                    placeholder="e.g. 150"
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>
              </Card.Body>
            </Card>
          ) : null}

          {/* STEP 5: GOALS & CHALLENGES */}
          {step === 5 ? (
            <View className="gap-4">
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
              >
                <Card.Body className="gap-4 p-5">
                  <View className="gap-2.5">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Financial Goals
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {FINANCIAL_GOALS.map((goal) => {
                        const selected = financialGoals.includes(goal);
                        return (
                          <Chip
                            key={goal}
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            onPress={() => toggleSelection(financialGoals, goal, setFinancialGoals)}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-white"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[12px] font-semibold ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {goal}
                            </Chip.Label>
                          </Chip>
                        );
                      })}
                    </View>
                  </View>

                  <Separator className="bg-[#E5E7EB]" />

                  <View className="gap-2.5">
                    <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                      Current Financial Challenges
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {FINANCIAL_CHALLENGES.map((challenge) => {
                        const selected = financialChallenges.includes(challenge);
                        return (
                          <Chip
                            key={challenge}
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            onPress={() =>
                              toggleSelection(
                                financialChallenges,
                                challenge,
                                setFinancialChallenges,
                              )
                            }
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#111827]" : "bg-white"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[12px] font-semibold ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {challenge}
                            </Chip.Label>
                          </Chip>
                        );
                      })}
                    </View>
                  </View>
                </Card.Body>
              </Card>

              <PressableFeedback
                onPress={() => router.push("/onboarding/statement" as Href)}
                accessibilityRole="button"
                accessibilityLabel="Import Bank Statement PDF"
                className="overflow-hidden rounded-3xl bg-[#F5F5F7] p-5"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#BFE3FF]">
                      <FileText size={19} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[15px] font-bold text-[#111827]">
                        Import Bank Statement (PDF)
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color="#6B7280" />
                </View>
              </PressableFeedback>
            </View>
          ) : null}
        </ScrollView>

        {/* Bottom Action Bar */}
        <View className="flex-row items-center gap-2.5 bg-white px-5 pt-2 pb-4">
          {step > 1 || isEditMode ? (
            <Button
              variant="secondary"
              size="lg"
              onPress={handleBack}
              isDisabled={isSaving}
              className="h-[52px] flex-1 rounded-full bg-[#F3F4F6]"
            >
              <Button.Label
                numberOfLines={1}
                className="font-sans text-[14px] font-semibold text-[#111827]"
              >
                Back
              </Button.Label>
            </Button>
          ) : null}

          {step < TOTAL_STEPS ? (
            <Button
              variant="primary"
              size="lg"
              onPress={() => void handleNext()}
              isDisabled={isSaving}
              className="h-[52px] flex-[2] rounded-full bg-[#111827]"
            >
              <Button.Label
                numberOfLines={1}
                className="font-sans text-[14px] font-semibold text-white"
              >
                {isSaving ? "Saving..." : "Continue"}
              </Button.Label>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              onPress={() => void handleFinish()}
              isDisabled={isSaving}
              className="h-[52px] flex-[2] rounded-full bg-[#111827]"
            >
              <Button.Label
                numberOfLines={1}
                className="font-sans text-[14px] font-semibold text-white"
              >
                {isSaving ? "Finishing..." : "Finish Setup"}
              </Button.Label>
            </Button>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

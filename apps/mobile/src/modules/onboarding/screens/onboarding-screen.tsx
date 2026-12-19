import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { Button, Card, Chip, Input, Separator, Spinner } from "heroui-native";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FileText, Plus, Trash9 } from "reicon-react-native";
import { Mascot, type MascotState } from "@/components/mascot";
import { useAuth } from "@/modules/auth";
import type {
  AdditionalIncomeSource,
  ExpenseCategoryKey,
  FinancialProfile,
  MonthlyExpensesMap,
  OnboardingPayload,
} from "../api/finance.api";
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

const STEP_META: Record<number, { title: string; subtitle: string; mascot: MascotState }> = {
  1: {
    title: "Tell Nemo about you",
    subtitle: "A few quick details help tailor your financial plan.",
    mascot: "happy",
  },
  2: {
    title: "Your income & pay cycle",
    subtitle: "Share how much you earn and how often you get paid.",
    mascot: "idle",
  },
  3: {
    title: "Monthly expenses",
    subtitle: "Rough estimates are great — you can refine them anytime.",
    mascot: "thinking",
  },
  4: {
    title: "Savings & commitments",
    subtitle: "Let's capture your current cushion and any debt.",
    mascot: "idle",
  },
  5: {
    title: "Goals & challenges",
    subtitle: "What would you like Nemo to help you achieve first?",
    mascot: "happy",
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
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F8FAFC]">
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
  const { user } = useAuth();
  const { isSaving, saveStep, finishOnboarding } = useOnboardingStore();

  const [step, setStep] = useState(() =>
    isEditMode ? 1 : Math.min(Math.max(profile?.onboardingStep || 1, 1), TOTAL_STEPS),
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      currency: profile?.currency || "USD",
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
      router.replace("/(tabs)/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not complete onboarding.");
    }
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Top Progress Header */}
        <View className="px-5 pt-2 pb-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#0047FF]">
              Step {step} of {TOTAL_STEPS}
            </Text>
            {isEditMode ? (
              <Pressable onPress={() => router.replace("/(tabs)/dashboard")}>
                <Text className="font-sans text-[13px] font-medium text-[#6B7280]">Close</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => void handleFinish()} disabled={isSaving}>
                <Text className="font-sans text-[13px] font-medium text-[#6B7280]">
                  Skip for now
                </Text>
              </Pressable>
            )}
          </View>

          <View className="mt-2.5 flex-row gap-1.5">
            {Array.from({ length: TOTAL_STEPS }, (_, idx) => {
              const active = idx + 1 <= step;
              return (
                <View
                  key={`progress-${idx + 1}`}
                  className={`h-1.5 flex-1 rounded-full ${
                    active ? "bg-[#0047FF]" : "bg-[#E5E7EB]"
                  }`}
                />
              );
            })}
          </View>
        </View>

        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ gap: 16, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Nemo Header Card */}
          <View className="flex-row items-center gap-3.5 rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-4">
            <Mascot size={58} state={isSaving ? "working" : meta.mascot} />
            <View className="flex-1 gap-0.5">
              <Text className="font-sans text-[18px] font-bold text-[#111827]">{meta.title}</Text>
              <Text className="font-sans text-[13px] leading-4 text-[#4B5563]">
                {meta.subtitle}
              </Text>
            </View>
          </View>

          {errorMsg ? (
            <View className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5">
              <Text className="font-sans text-[13px] text-[#DC2626]">{errorMsg}</Text>
            </View>
          ) : null}

          {/* STEP 1: PERSONAL INFO */}
          {step === 1 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-4 p-4">
                <View className="gap-1">
                  <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">Name</Text>
                  <Text className="font-sans text-[15px] font-semibold text-[#111827]">
                    {user?.name || "Nemo User"}
                  </Text>
                </View>

                <Separator className="bg-[#F1F5F9]" />

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Age Range
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {AGE_RANGES.map((item) => {
                      const selected = ageRange === item;
                      return (
                        <Pressable key={item} onPress={() => setAgeRange(item)}>
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[13px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {item}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Employment Status
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {EMPLOYMENT_STATUSES.map((status) => {
                      const selected = employmentStatus === status;
                      return (
                        <Pressable key={status} onPress={() => setEmploymentStatus(status)}>
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[13px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {status}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Occupation (Optional)
                  </Text>
                  <Input
                    value={occupation}
                    onChangeText={setOccupation}
                    placeholder="e.g. Software Engineer, Designer, Student"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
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
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-4 p-4">
                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Monthly Income (USD $)
                  </Text>
                  <Input
                    value={monthlyIncomeText}
                    onChangeText={setMonthlyIncomeText}
                    keyboardType="numeric"
                    placeholder="e.g. 4500"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[15px] font-semibold text-[#111827]"
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Pay Frequency
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {PAY_FREQUENCIES.map((freq) => {
                      const selected = payFrequency === freq.id;
                      return (
                        <Pressable key={freq.id} onPress={() => setPayFrequency(freq.id)}>
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[13px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {freq.label}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Primary Income Source
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {INCOME_SOURCES.map((src) => {
                      const selected = primaryIncomeSource === src;
                      return (
                        <Pressable key={src} onPress={() => setPrimaryIncomeSource(src)}>
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[13px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {src}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Separator className="bg-[#F1F5F9]" />

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Additional Income Sources (Optional)
                  </Text>
                  {additionalSources.map((item, idx) => (
                    <View
                      key={`${item.source}-${idx}`}
                      className="flex-row items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2"
                    >
                      <Text className="font-sans text-[13px] font-medium text-[#111827]">
                        {item.source} · ${item.amount.toLocaleString()}
                      </Text>
                      <Pressable
                        onPress={() =>
                          setAdditionalSources((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash9 size={16} color="#EF4444" />
                      </Pressable>
                    </View>
                  ))}

                  <View className="flex-row items-center gap-2">
                    <Input
                      value={newSourceName}
                      onChangeText={setNewSourceName}
                      placeholder="Source (e.g. Side gig)"
                      className="h-10 flex-1 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 font-sans text-[13px]"
                    />
                    <Input
                      value={newSourceAmount}
                      onChangeText={setNewSourceAmount}
                      keyboardType="numeric"
                      placeholder="$"
                      className="h-10 w-24 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 font-sans text-[13px]"
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      variant="outline"
                      onPress={handleAddExtraSource}
                      accessibilityLabel="Add income source"
                      className="h-10 w-10 rounded-xl border-[#E5E7EB] bg-white"
                    >
                      <Plus size={16} color="#0047FF" />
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
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3.5 p-4">
                <View className="flex-row items-center justify-between rounded-xl bg-[#F8FAFC] px-3.5 py-2.5">
                  <Text className="font-sans text-[13px] font-medium text-[#6B7280]">
                    Estimated Monthly Total
                  </Text>
                  <Text className="font-sans text-[16px] font-bold text-[#111827]">
                    ${totalMonthlyExpenses.toLocaleString()}
                  </Text>
                </View>

                {EXPENSE_CATEGORIES.map((cat) => (
                  <View key={cat.key} className="flex-row items-center justify-between gap-3">
                    <Text className="font-sans flex-1 text-[13px] font-medium text-[#374151]">
                      {cat.label}
                    </Text>
                    <Input
                      value={expenseInputs[cat.key]}
                      onChangeText={(val) =>
                        setExpenseInputs((prev) => ({ ...prev, [cat.key]: val }))
                      }
                      keyboardType="numeric"
                      placeholder={cat.placeholder}
                      className="h-10 w-28 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-right font-sans text-[14px] font-medium text-[#111827]"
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
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-4 p-4">
                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Current Savings ($)
                  </Text>
                  <Input
                    value={currentSavingsText}
                    onChangeText={setCurrentSavingsText}
                    keyboardType="numeric"
                    placeholder="e.g. 5000"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Existing Total Debt ($)
                  </Text>
                  <Input
                    value={existingDebtText}
                    onChangeText={setExistingDebtText}
                    keyboardType="numeric"
                    placeholder="e.g. 2500 (0 if none)"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Monthly Debt Repayments ($)
                  </Text>
                  <Input
                    value={monthlyDebtRepaymentText}
                    onChangeText={setMonthlyDebtRepaymentText}
                    keyboardType="numeric"
                    placeholder="e.g. 250"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>

                <View className="gap-1.5">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Other Regular Commitments ($/mo)
                  </Text>
                  <Input
                    value={otherCommitmentsText}
                    onChangeText={setOtherCommitmentsText}
                    keyboardType="numeric"
                    placeholder="e.g. 150"
                    className="h-11 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 font-sans text-[14px] text-[#111827]"
                  />
                </View>
              </Card.Body>
            </Card>
          ) : null}

          {/* STEP 5: GOALS & CHALLENGES */}
          {step === 5 ? (
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-4 p-4">
                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Financial Goals
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {FINANCIAL_GOALS.map((goal) => {
                      const selected = financialGoals.includes(goal);
                      return (
                        <Pressable
                          key={goal}
                          onPress={() => toggleSelection(financialGoals, goal, setFinancialGoals)}
                        >
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[12px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {goal}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Separator className="bg-[#F1F5F9]" />

                <View className="gap-2">
                  <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                    Current Financial Challenges
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {FINANCIAL_CHALLENGES.map((challenge) => {
                      const selected = financialChallenges.includes(challenge);
                      return (
                        <Pressable
                          key={challenge}
                          onPress={() =>
                            toggleSelection(financialChallenges, challenge, setFinancialChallenges)
                          }
                        >
                          <Chip
                            size="md"
                            variant={selected ? "primary" : "soft"}
                            className={`rounded-full px-3.5 py-1.5 ${
                              selected ? "bg-[#0047FF]" : "bg-[#F3F4F6]"
                            }`}
                          >
                            <Chip.Label
                              className={`font-sans text-[12px] font-medium ${
                                selected ? "text-white" : "text-[#374151]"
                              }`}
                            >
                              {challenge}
                            </Chip.Label>
                          </Chip>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Separator className="bg-[#F1F5F9]" />

                <View className="gap-2.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5">
                  <View className="flex-row items-center gap-2.5">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
                      <FileText size={18} color="#0047FF" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-sans text-[13px] font-bold text-[#111827]">
                        Optional: Import Bank Statement
                      </Text>
                      <Text className="font-sans text-[11px] text-[#4B5563]">
                        Upload a PDF statement so Nemo can extract your real transactions.
                      </Text>
                    </View>
                  </View>
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => router.push("/onboarding/statement" as Href)}
                    className="h-9 rounded-full border-[#BFDBFE] bg-white"
                  >
                    <Button.Label className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      Upload PDF Statement
                    </Button.Label>
                  </Button>
                </View>
              </Card.Body>
            </Card>
          ) : null}
        </ScrollView>

        {/* Bottom Navigation Bar */}
        <View className="flex-row items-center gap-3 border-t border-[#E5E7EB] bg-white px-5 py-3.5">
          {step > 1 || isEditMode ? (
            <Button
              variant="outline"
              size="lg"
              onPress={handleBack}
              isDisabled={isSaving}
              className="h-12 flex-1 rounded-full border-[#E5E7EB] bg-white"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-[#111827]">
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
              className="h-12 flex-[2] rounded-full bg-[#0047FF]"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-white">
                {isSaving ? "Saving..." : "Continue"}
              </Button.Label>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              onPress={() => void handleFinish()}
              isDisabled={isSaving}
              className="h-12 flex-[2] rounded-full bg-[#0047FF]"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-white">
                {isSaving ? "Finishing..." : "Finish Setup"}
              </Button.Label>
            </Button>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

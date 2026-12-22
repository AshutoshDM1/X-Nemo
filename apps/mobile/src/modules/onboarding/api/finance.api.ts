import { apiJson } from "@/lib/api-client";

export type AdditionalIncomeSource = {
  source: string;
  amount: number;
};

export type ExpenseCategoryKey =
  | "housing"
  | "groceries"
  | "transportation"
  | "utilities"
  | "shopping"
  | "entertainment"
  | "subscriptions"
  | "healthcare"
  | "other";

export type MonthlyExpensesMap = Partial<Record<ExpenseCategoryKey, number>>;

export type FinancialProfile = {
  id: string;
  userId: string;
  ageRange: string | null;
  employmentStatus: string | null;
  occupation: string | null;
  currency: string;
  monthlyIncome: number;
  primaryIncomeSource: string | null;
  additionalIncomeSources: AdditionalIncomeSource[];
  payFrequency: string;
  monthlyExpenses: MonthlyExpensesMap;
  currentSavings: number;
  existingDebt: number;
  monthlyDebtRepayment: number;
  otherCommitments: number;
  financialGoals: string[];
  financialChallenges: string[];
  resolvedFields?: Record<string, boolean>;
  overallMonthlyBudget?: number | null;
  initialSavingsGoal?: InitialSavingsGoal | null;
  onboardingStep: number;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export type InitialSavingsGoal = {
  title: string;
  targetAmount: number;
  targetDate?: string;
};

export type OnboardingPayload = Partial<
  Omit<FinancialProfile, "id" | "userId" | "createdAt" | "updatedAt" | "onboardingCompleted">
> & {
  overallMonthlyBudget?: number;
  initialSavingsGoal?: InitialSavingsGoal | null;
};

export async function getFinancialProfile(): Promise<FinancialProfile> {
  const data = await apiJson<{ profile: FinancialProfile }>("/api/v1/finance/profile");
  return data.profile;
}

export async function updateFinancialProfile(
  payload: OnboardingPayload,
): Promise<FinancialProfile> {
  const data = await apiJson<{ profile: FinancialProfile }>("/api/v1/finance/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data.profile;
}

export async function saveOnboardingStep(payload: OnboardingPayload): Promise<FinancialProfile> {
  const data = await apiJson<{ profile: FinancialProfile }>("/api/v1/finance/onboarding", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return data.profile;
}

export async function completeOnboarding(payload: OnboardingPayload): Promise<FinancialProfile> {
  const data = await apiJson<{ profile: FinancialProfile }>("/api/v1/finance/onboarding/complete", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.profile;
}

export type VoiceOnboardingExtractionResponse = {
  extractedFields: OnboardingPayload;
  noneFields?: string[];
  resolvedFields?: Record<string, boolean>;
  replyText: string;
  isCompleteSuggestion: boolean;
};

export async function extractOnboardingFromVoice(
  transcript: string,
  currentProfile: OnboardingPayload,
  explicitlyResolvedFields?: string[],
  isEditMode?: boolean,
): Promise<VoiceOnboardingExtractionResponse> {
  return apiJson<VoiceOnboardingExtractionResponse>("/api/v1/ai/onboarding-voice", {
    method: "POST",
    body: JSON.stringify({
      transcript,
      currentProfile,
      ...(explicitlyResolvedFields && explicitlyResolvedFields.length > 0
        ? { explicitlyResolvedFields }
        : {}),
      ...(typeof isEditMode === "boolean" ? { isEditMode } : {}),
    }),
  });
}

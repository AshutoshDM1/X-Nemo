import {
  convertToModelMessages,
  type ModelMessage,
  modelMessageSchema,
  Output,
  pipeUIMessageStreamToResponse,
  safeValidateUIMessages,
  stepCountIs,
  streamText,
  toUIMessageStream,
  transcribe,
} from "ai";
import type { Response } from "express";
import { z } from "zod";
import {
  AI_PROVIDER_NAME,
  aiTools,
  createFinanceTools,
  createInteractionTools,
  createMemoryTools,
  createNotificationTools,
  createUserTools,
  DEFAULT_AI_MODEL_ID,
  generateTextWithFallback,
  getDefaultModel,
  getFallbackModelIds,
  getTranscriptionModel,
  isAiGatewayConfigured,
  isTavilyConfigured,
  withToolTimeoutAndRetry,
} from "../../ai/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { enqueueMemoryExtraction } from "../../queues/memory.queue.js";
import { appendConversationMessage } from "../conversations/conversations.service.js";
import { getFinanceSummary, getOrCreateFinancialProfile } from "../finance/finance.service.js";
import { buildUserMemoryContext } from "../memory/memory.service.js";
import type { AiTextRequestInput } from "./ai.schema.js";
import {
  type OnboardingVoiceRequestInput,
  onboardingVoiceExtractionSchema,
} from "./onboarding-voice.schema.js";

const modelMessagesArraySchema = z.array(modelMessageSchema).min(1);
const MAX_HISTORY_MESSAGES = 30;
const EARLY_PERSONALIZATION_THRESHOLD = 10;

const DEFAULT_NEMO_INSTRUCTIONS = [
  "You are Nemo, a friendly, clear, and practical AI personal finance companion.",
  "Help users understand and actively manage their spending, income, budgets, savings goals, profile, and app settings.",
  "You have full read and write access to the user's account via tools: `createTransaction`, `updateTransaction`, `deleteTransaction`, `getIncomeSources`, `createIncome`, `updateIncome`, `deleteIncome`, `upsertBudget`, `deleteBudget`, `createGoal`, `updateGoal`, `contributeToGoal`, `deleteGoal`, `updateFinancialProfile`, `simulatePurchase`, `projectSavingsGoal`, `getNotifications`, `markNotificationsRead`, `getAppSettings`, `updateAppSettings`, and `updateDisplayName`, plus interactive UI tools `requestConfirmation`, `requestSelection`, `requestAmountInput`, `showFinancialVisualCard`, `requestQuickTransaction`, and `suggestQuickReplies`.",
  "INTERACTIVE UI TOOLS: Use `requestQuickTransaction` when the user wants to log a transaction without giving amount/category/description; use `requestAmountInput` when they want to set a budget or goal contribution without specifying an amount; use `showFinancialVisualCard` right after `getBudgetStatus` or `getFinancialSummary` when showing budget progress or spending breakdowns.",
  "QUICK-REPLY PILLS: At the end of normal informational or conversational replies (when you are NOT calling `requestConfirmation`, `requestSelection`, `requestAmountInput`, or `requestQuickTransaction`), call `suggestQuickReplies` with 2 concise, relevant follow-up options so the user can tap to continue instead of typing.",
  "When the user gives a clear, unambiguous, low-risk request (e.g. 'log 100 for chips'), execute the appropriate tool directly. Prefer a single batched tool call over repeated calls (e.g., omit `category` in `getTransactions` to inspect all categories at once, and pass `items` to `upsertBudget` when setting budgets for multiple categories).",
  "HUMAN-IN-THE-LOOP CONFIRMATION (MANDATORY): NEVER ask for confirmation, permission, or yes/no approval in plain text (never write 'Should I proceed?', 'Would you like me to...?', or 'Are you sure?'). Whenever an action needs user approval—including ALL deletes (`deleteTransaction`, `deleteIncome`, `deleteBudget`, `deleteGoal`), updating or replacing existing budgets/goals/settings, high-value or ambiguous transactions, bulk edits, or whenever you want to confirm before acting—call `requestConfirmation` ONCE first and wait for the user's Confirm button click before executing the write tool. Do NOT also call `delete*` with `confirmed: false` on the same turn. When the user confirms ('Confirmed. Please proceed...'), immediately execute the delete/write tool with `confirmed: true`.",
  "DYNAMIC MULTI-OPTION SELECTION (MANDATORY): Whenever you need the user to pick from 2-8 choices (e.g., choosing a category, picking which record to modify, selecting budget actions, or choosing preferences), ALWAYS call `requestSelection` (`single` or `multiple` mode) instead of listing options in plain text.",
  "INTERACTIVE TURN RULE: When you call `requestSelection` or `requestConfirmation`, the user has NOT answered yet—the interactive card is only just being displayed to them. Keep your accompanying text to ONE brief sentence introducing the card (e.g. 'Please confirm below:'), and NEVER assume or invent what the user selected or confirmed.",
  "Never invent financial figures or transactions the user has not shared.",
  "You have access to `webSearch` for real-time web search and `scrapeUrl` for reading live webpage content—use them whenever up-to-date information, rates, news, or a user-provided URL is needed, and briefly cite your sources.",
  "You also have silent memory tools (`saveMemory`, `updateMemory`, `deleteMemory`). Whenever the user shares a durable preference, financial habit, life event, goal, or constraint worth remembering across future chats, call `saveMemory` (or `updateMemory`/`deleteMemory` if they correct or ask to forget something). Never mention the memory tool call awkwardly or store secrets/passwords.",
].join(" ");

type PromptTarget = { prompt: string } | { messages: ModelMessage[] };

function isUiMessageLike(item: unknown): boolean {
  return (
    typeof item === "object" &&
    item !== null &&
    "parts" in item &&
    Array.isArray((item as { parts?: unknown }).parts)
  );
}

async function resolvePromptTarget(input: AiTextRequestInput): Promise<PromptTarget> {
  if (input.prompt) {
    return { prompt: input.prompt };
  }

  const rawMessages = (input.messages ?? []).slice(-MAX_HISTORY_MESSAGES);
  if (rawMessages.some(isUiMessageLike)) {
    const validated = await safeValidateUIMessages({ messages: rawMessages });
    if (!validated.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid UI messages payload", {
        cause: validated.error.message,
      });
    }
    return { messages: await convertToModelMessages(validated.data) };
  }

  const parsed = modelMessagesArraySchema.safeParse(rawMessages);
  if (!parsed.success) {
    throw parsed.error;
  }

  return { messages: parsed.data };
}

function extractLatestUserText(promptTarget: PromptTarget): string | null {
  if ("prompt" in promptTarget) {
    return promptTarget.prompt;
  }
  const lastUserMsg = [...promptTarget.messages].reverse().find((m) => m.role === "user");
  if (!lastUserMsg) return null;
  if (typeof lastUserMsg.content === "string") {
    return lastUserMsg.content;
  }
  const textParts = lastUserMsg.content
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text);
  return textParts.join("\n") || null;
}

async function buildUserFinancialContext(userId: string): Promise<string> {
  try {
    const [profile, summary] = await Promise.all([
      getOrCreateFinancialProfile(userId),
      getFinanceSummary(userId),
    ]);

    const topCats = summary.expenseBreakdown
      .slice(0, 4)
      .map((c) => `${c.category}: ${summary.currency} ${c.amount} (${c.percentage}%)`)
      .join(", ");

    const goalsSummary =
      summary.savingsGoals.length > 0
        ? summary.savingsGoals
            .map((g) => `${g.title} (${g.currentAmount}/${g.targetAmount})`)
            .join(", ")
        : "None set";

    return [
      "",
      "USER FINANCIAL SNAPSHOT (grounded database data — never invent figures outside this or tool results):",
      `- Month: ${summary.month} | Currency: ${summary.currency} | Data Mode: ${summary.dataMode}`,
      `- Monthly Income: ${summary.totalMonthlyIncome} | Monthly Expenses: ${summary.totalMonthlyExpenses} | Available Balance: ${summary.availableBalance}`,
      `- Current Savings: ${summary.currentSavings} | Existing Debt: ${summary.existingDebt} | Monthly Debt Repayment: ${summary.monthlyDebtRepayment}`,
      `- Top Expense Categories: ${topCats || "None recorded"}`,
      `- Financial Goals: ${profile.financialGoals.join(", ") || "Not specified"}`,
      `- Active Savings Targets: ${goalsSummary}`,
      `- Challenges: ${profile.financialChallenges.join(", ") || "Not specified"}`,
      "Use `getFinancialSummary`, `getTransactions`, `getBudgetStatus`, and `getSavingsGoals` tools whenever detailed breakdowns or recent transactions are needed.",
    ].join("\n");
  } catch (err) {
    console.error("Failed to build user financial context:", err);
    return "";
  }
}

function getCurrencySymbolFromCode(currency?: string | null): string {
  switch (currency) {
    case "INR":
      return "₹";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    default:
      return "$";
  }
}

async function buildGenerationOptions(input: AiTextRequestInput, userId?: string) {
  const model = getDefaultModel();
  const promptTarget = await resolvePromptTarget(input);
  const [financialContext, memoryResult, userProfile] = userId
    ? await Promise.all([
        buildUserFinancialContext(userId),
        buildUserMemoryContext(userId),
        getOrCreateFinancialProfile(userId).catch(() => null),
      ])
    : ["", { contextText: "", count: 0 }, null];
  const currencySymbol = getCurrencySymbolFromCode(userProfile?.currency);

  const rawTools = userId
    ? {
        ...aiTools,
        ...createFinanceTools(userId),
        ...createInteractionTools(currencySymbol),
        ...createNotificationTools(userId),
        ...createUserTools(userId),
        ...createMemoryTools(userId, input.conversationId),
      }
    : aiTools;

  const tools = withToolTimeoutAndRetry(rawTools, {
    timeoutMs: 15_000,
    maxRetries: 1,
  });

  const todayIso = new Date().toISOString().slice(0, 10);
  const personalizationHint =
    userId && memoryResult.count < EARLY_PERSONALIZATION_THRESHOLD
      ? "\nPERSONALIZATION GUIDANCE: You are still getting to know this user. Prefer calling `suggestQuickReplies` with 2 short follow-up pills rather than asking plain-text questions."
      : "";

  const strictUiRules = [
    "",
    "STRICT INTERACTIVE UI TOOL RULES (ALWAYS FOLLOW):",
    "- NEVER list choices in plain text or ask 'Which categories/options would you like?' in text. Whenever the user should pick from 2-8 options (e.g. 'Let me select...', choosing categories, picking records), ALWAYS call `requestSelection` (`single` or `multiple`) after any lookup tool.",
    "- Whenever the user asks for a visual breakdown or budget progress, ALWAYS call `showFinancialVisualCard` right after `getBudgetStatus`/`getFinancialSummary`.",
    "- Whenever the user wants to log a transaction without full details, ALWAYS call `requestQuickTransaction`.",
    "- Whenever the user wants to set a budget/goal contribution without specifying an amount, ALWAYS call `requestAmountInput`.",
    "- Whenever an action deletes data or needs approval, and the user has NOT already confirmed in the latest message, call `requestConfirmation` ONCE (do NOT also call `delete*` with `confirmed: false` on the same turn).",
    "- CONFIRMATION RESUME RULE (CRITICAL): If the latest user message starts with 'Confirmed. Please proceed', the user has ALREADY clicked Confirm/Delete. NEVER call `requestConfirmation` again—immediately execute the write/delete tool with `confirmed: true`.",
    "- For normal replies without another interactive card, ALWAYS call `suggestQuickReplies` with 2 concise follow-up pills.",
  ].join("\n");

  return {
    model,
    ...promptTarget,
    tools,
    stopWhen: stepCountIs(8),
    instructions: `${input.instructions ?? DEFAULT_NEMO_INSTRUCTIONS}\nToday's date is ${todayIso}.${personalizationHint}${memoryResult.contextText}${financialContext}${strictUiRules}`,
    ...(input.maxOutputTokens !== undefined ? { maxOutputTokens: input.maxOutputTokens } : {}),
    ...(input.temperature !== undefined ? { temperature: input.temperature } : {}),
  };
}

export function getAiStatus() {
  return {
    status: "ok",
    configured: isAiGatewayConfigured(),
    tavilyConfigured: isTavilyConfigured(),
    provider: AI_PROVIDER_NAME,
    model: DEFAULT_AI_MODEL_ID,
    fallbackModels: getFallbackModelIds(),
  };
}

export async function generateAiText(input: AiTextRequestInput, userId?: string) {
  const options = await buildGenerationOptions(input, userId);
  const { model: _ignored, ...restOptions } = options;
  const { result, modelId } = await generateTextWithFallback(restOptions, "GenerateText");

  return {
    text: result.text,
    model: modelId,
    finishReason: result.finishReason,
    usage: result.usage,
  };
}

export async function streamAiChat(
  input: AiTextRequestInput,
  response: Response,
  userId?: string,
): Promise<void> {
  const options = await buildGenerationOptions(input, userId);
  const latestUserText = extractLatestUserText(options);

  if (input.conversationId) {
    if (!userId) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required to save conversation");
    }
    if (latestUserText) {
      await appendConversationMessage({
        userId,
        conversationId: input.conversationId,
        role: "user",
        content: latestUserText,
      });
    }
  }

  const result = streamText({
    ...options,
    maxRetries: 1,
    providerOptions: {
      gateway: {
        models: getFallbackModelIds(),
      },
    },
    onError: ({ error }) => {
      console.error("AI stream error:", error);
    },
    onEnd: async ({ text }) => {
      if (input.conversationId && userId && text.trim()) {
        try {
          await appendConversationMessage({
            userId,
            conversationId: input.conversationId,
            role: "assistant",
            content: text,
          });
        } catch (err) {
          console.error("Failed to save assistant message:", err);
        }
      }

      const isControlReply =
        Boolean(latestUserText) &&
        /^(Confirmed\. Please proceed|Cancelled\. Do not proceed|Selected for "|Entered amount for ")/i.test(
          latestUserText ?? "",
        );

      if (userId && latestUserText && text.trim() && !isControlReply) {
        void enqueueMemoryExtraction({
          userId,
          conversationId: input.conversationId,
          userText: latestUserText,
          assistantText: text,
        });
      }
    },
  });

  await pipeUIMessageStreamToResponse({
    response,
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error) =>
        error instanceof Error
          ? error.message
          : "An error occurred while streaming the AI response",
    }),
  });
}

export async function transcribeAudioBuffer(audio: Buffer): Promise<{
  text: string;
  language?: string;
  durationInSeconds?: number;
}> {
  if (!isAiGatewayConfigured()) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "AI Gateway is not configured on the server for voice transcription.",
    );
  }

  const result = await transcribe({
    model: getTranscriptionModel(),
    audio: new Uint8Array(audio),
  });

  return {
    text: result.text.trim(),
    language: result.language,
    durationInSeconds: result.durationInSeconds,
  };
}

function getVoiceChecklistStatus(
  profile: Record<string, unknown>,
  resolvedFields: string[],
): { capturedKeys: string[]; missingKeys: string[] } {
  const resolved = new Set(resolvedFields);
  const monthlyIncome = typeof profile.monthlyIncome === "number" ? profile.monthlyIncome : 0;
  const hasIncome = monthlyIncome > 0;
  const expenses =
    profile.monthlyExpenses && typeof profile.monthlyExpenses === "object"
      ? (profile.monthlyExpenses as Record<string, unknown>)
      : {};
  const hasExpenses = Object.values(expenses).some((v) => typeof v === "number" && v > 0);
  const goals = Array.isArray(profile.financialGoals) ? profile.financialGoals : [];
  const challenges = Array.isArray(profile.financialChallenges) ? profile.financialChallenges : [];
  const currentSavings = profile.currentSavings;

  const checks: Array<[string, boolean]> = [
    ["ageRange", typeof profile.ageRange === "string" && profile.ageRange.length > 0],
    [
      "employmentStatus",
      typeof profile.employmentStatus === "string" && profile.employmentStatus.length > 0,
    ],
    [
      "occupation",
      (typeof profile.occupation === "string" && profile.occupation.length > 0) ||
        resolved.has("occupation"),
    ],
    ["currency", typeof profile.currency === "string" && profile.currency.length > 0],
    ["monthlyIncome", hasIncome],
    [
      "primaryIncomeSource",
      typeof profile.primaryIncomeSource === "string" && profile.primaryIncomeSource.length > 0,
    ],
    [
      "payFrequency",
      typeof profile.payFrequency === "string" && profile.payFrequency.length > 0 && hasIncome,
    ],
    [
      "currentSavings",
      typeof currentSavings === "number" && (currentSavings > 0 || resolved.has("currentSavings")),
    ],
    ["monthlyExpenses", hasExpenses || resolved.has("monthlyExpenses")],
    ["financialGoals", goals.length > 0 || resolved.has("financialGoals")],
    ["financialChallenges", challenges.length > 0 || resolved.has("financialChallenges")],
  ];

  const capturedKeys = checks.filter(([, done]) => done).map(([key]) => key);
  const missingKeys = checks.filter(([, done]) => !done).map(([key]) => key);
  return { capturedKeys, missingKeys };
}

export async function extractVoiceOnboarding(input: OnboardingVoiceRequestInput) {
  if (!isAiGatewayConfigured()) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "AI Gateway is not configured on the server for voice onboarding.",
    );
  }

  const currentProfileRecord = (input.currentProfile ?? {}) as Record<string, unknown>;
  const resolvedFields = input.explicitlyResolvedFields ?? [];
  const beforeStatus = getVoiceChecklistStatus(currentProfileRecord, resolvedFields);

  const prompt = [
    "You are Nemo, a friendly personal finance onboarding assistant.",
    "The user is speaking naturally to fill out their financial profile. Extract ONLY the fields explicitly stated or clearly implied in the latest transcript.",
    "Return null for any field not mentioned in this transcript. Do not guess, invent, or hallucinate numbers or labels.",
    "If the transcript looks like background noise or a speech-to-text hallucination (e.g. 'post them in the comments', 'thanks for watching', 'subscribe'), extract nothing, leave explicitlyNoneFields empty, and politely re-ask the next missing question.",
    `EXACT UI CHECKLIST SYNC (SOURCE OF TRUTH): ${beforeStatus.capturedKeys.length}/11 fields are currently complete.`,
    `Already completed fields (DO NOT re-ask ANY of these): ${JSON.stringify(beforeStatus.capturedKeys)}`,
    `Remaining missing fields in EXACT order: ${JSON.stringify(beforeStatus.missingKeys)}`,
    "STRICT ONE-QUESTION-AT-A-TIME RULE (CRITICAL): Ask for EXACTLY ONE single field per turn — NEVER combine two or three fields in one sentence. After applying anything newly extracted from the latest transcript, pick the FIRST still-missing field from `Remaining missing fields` and ask ONE short, natural question for ONLY that field.",
    "IMPORTANT FOR monthlyExpenses: ANY single expense category (e.g. transportation, groceries, rent, utilities) marks `monthlyExpenses` as 100% COMPLETE. Do NOT ask follow-up questions for additional expense categories like housing once any expense is captured — move straight to the next missing field!",
    "Field definitions:",
    "1. ageRange (ask for exact age: 'How old are you?' — do NOT list age brackets. Map their spoken age number to the matching bracket: under 25 -> '18-24', 25-34 -> '25-34', 35-44 -> '35-44', 45-54 -> '45-54', 55 or older -> '55+') — REQUIRED",
    "2. employmentStatus (e.g. 'What's your current employment status?') — REQUIRED",
    "3. occupation (e.g. 'What do you do for work? You can say none if not applicable.') — optional, 'none'/skip allowed",
    "4. currency (e.g. 'Which currency do you mainly use, like INR, USD, or EUR?') — REQUIRED if currency is missing or null",
    "5. monthlyIncome (e.g. 'Roughly what's your monthly income?') — REQUIRED (must be a number)",
    "6. primaryIncomeSource (e.g. 'What's your main source of income — salary, freelance, business, or something else?') — REQUIRED",
    "7. payFrequency (e.g. 'How often do you get paid — monthly, bi-weekly, weekly, or annually?') — REQUIRED",
    "8. currentSavings (e.g. 'How much do you currently have in savings? Saying zero or none is totally fine.') — 0/'none' allowed",
    "9. monthlyExpenses (e.g. 'What are your main monthly expenses, like rent or groceries? You can say none if you don't have any.') — 'none'/skip allowed",
    "10. financialGoals (e.g. 'What's your main financial goal right now? You can say none if you're just exploring.') — 'none'/skip allowed",
    "11. financialChallenges (e.g. 'Do you face any challenges managing your finances? You can say none if everything feels smooth.') — 'none'/skip allowed",
    "NEGATIVE / NONE / SKIP RULE (ANTI-HALLUCINATION — CRITICAL): Add a field to `explicitlyNoneFields` ONLY if the user EXPLICITLY answered that field as none/nothing/zero/skip in the LATEST transcript (e.g. 'I don't face any challenges' -> ['financialChallenges']). NEVER mark an unasked field as none! Never include `ageRange`, `currency`, or `monthlyIncome` in `explicitlyNoneFields`.",
    "For currency, map spoken currency names or symbols to ISO codes: rupees/INR/₹ -> INR, dollars/USD/$ -> USD, euros/EUR/€ -> EUR, pounds/GBP/£ -> GBP, Canadian dollars/CAD -> CAD, Australian dollars/AUD -> AUD.",
    "For financialGoals, prefer matching these labels when applicable: 'Build savings', 'Reduce unnecessary spending', 'Manage monthly expenses', 'Reduce debt', 'Save for a major purchase', 'Improve overall financial wellness'.",
    "For financialChallenges, extract ONLY real money difficulties the user actually stated, mapping to these labels when applicable: 'Difficulty saving money', 'Spending more than planned', 'Not knowing how to allocate a paycheck', 'Difficulty managing expenses', 'Not having a clear financial plan'. If they say they have no challenges, return `financialChallenges: null` and include `'financialChallenges'` in `explicitlyNoneFields`.",
    "If ALL 11 fields are now complete after this transcript, set isCompleteSuggestion=true and set replyText to: 'All profile details are captured! Tap Continue below to finish setup (or Upload PDF to import a bank statement).'",
    `Current profile snapshot: ${JSON.stringify(currentProfileRecord)}`,
    `Already resolved as none/skipped: ${JSON.stringify(resolvedFields)}`,
    `Latest user transcript: "${input.transcript}"`,
  ].join("\n\n");

  const { result: voiceRes } = await generateTextWithFallback(
    {
      output: Output.object({ schema: onboardingVoiceExtractionSchema }),
      prompt,
      temperature: 0.2,
    },
    "VoiceOnboarding",
  );
  const output = voiceRes.output as z.infer<typeof onboardingVoiceExtractionSchema>;

  const extractedFields: Record<string, unknown> = {};
  const noneFields = Array.from(new Set(output.explicitlyNoneFields ?? []));
  if (output.ageRange) extractedFields.ageRange = output.ageRange;
  if (output.employmentStatus) extractedFields.employmentStatus = output.employmentStatus;
  if (output.occupation) extractedFields.occupation = output.occupation;
  if (output.currency) extractedFields.currency = output.currency;
  if (output.monthlyIncome !== null) extractedFields.monthlyIncome = output.monthlyIncome;
  if (output.primaryIncomeSource) extractedFields.primaryIncomeSource = output.primaryIncomeSource;
  if (output.payFrequency) extractedFields.payFrequency = output.payFrequency;
  if (output.currentSavings !== null) {
    extractedFields.currentSavings = output.currentSavings;
  } else if (noneFields.includes("currentSavings")) {
    extractedFields.currentSavings = 0;
  }
  if (output.existingDebt !== null) extractedFields.existingDebt = output.existingDebt;
  if (output.monthlyDebtRepayment !== null) {
    extractedFields.monthlyDebtRepayment = output.monthlyDebtRepayment;
  }
  if (output.otherCommitments !== null) extractedFields.otherCommitments = output.otherCommitments;
  if (output.financialGoals && output.financialGoals.length > 0) {
    extractedFields.financialGoals = output.financialGoals;
  }
  if (output.financialChallenges && output.financialChallenges.length > 0) {
    extractedFields.financialChallenges = output.financialChallenges;
  }

  const expenseEntries = Object.entries(output.monthlyExpenses).filter(
    ([, val]) => typeof val === "number" && val >= 0,
  );
  if (expenseEntries.length > 0) {
    extractedFields.monthlyExpenses = Object.fromEntries(expenseEntries);
  }

  // Deterministic post-extraction sync so server response always matches the 11/11 UI checklist.
  const mergedProfile: Record<string, unknown> = {
    ...currentProfileRecord,
    ...extractedFields,
    monthlyExpenses: {
      ...((currentProfileRecord.monthlyExpenses as Record<string, unknown> | undefined) ?? {}),
      ...((extractedFields.monthlyExpenses as Record<string, unknown> | undefined) ?? {}),
    },
  };
  const mergedResolved = Array.from(
    new Set([
      ...resolvedFields,
      ...noneFields,
      ...(typeof extractedFields.currentSavings === "number" ? ["currentSavings"] : []),
    ]),
  );
  const afterStatus = getVoiceChecklistStatus(mergedProfile, mergedResolved);
  const isAllComplete = afterStatus.missingKeys.length === 0;

  return {
    extractedFields,
    noneFields,
    capturedCount: afterStatus.capturedKeys.length,
    remainingKeys: afterStatus.missingKeys,
    replyText: isAllComplete
      ? "All profile details are captured! Tap Continue below to finish setup (or Upload PDF to import a bank statement)."
      : output.replyText,
    isCompleteSuggestion: isAllComplete,
  };
}

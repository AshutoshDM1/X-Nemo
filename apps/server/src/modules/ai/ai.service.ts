import {
  convertToModelMessages,
  generateSpeech,
  type ModelMessage,
  modelMessageSchema,
  Output,
  pipeUIMessageStreamToResponse,
  safeValidateUIMessages,
  stepCountIs,
  streamText,
  type ToolSet,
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
  DEFAULT_SPEECH_VOICE,
  generateTextWithFallback,
  getDefaultModel,
  getFallbackModelIds,
  getSpeechModel,
  getTranscriptionModel,
  isAiGatewayConfigured,
  isTavilyConfigured,
  withToolTimeoutAndRetry,
} from "../../ai/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { enqueueMemoryExtraction } from "../../queues/memory.queue.js";
import { appendConversationMessage } from "../conversations/conversations.service.js";
import {
  createGoal,
  getFinanceSummary,
  getHydratedFinancialProfile,
  getOrCreateFinancialProfile,
  saveOnboardingProgress,
  upsertBudget,
} from "../finance/finance.service.js";
import { buildUserMemoryContext } from "../memory/memory.service.js";
import type { AiSpeakRequestInput, AiTextRequestInput } from "./ai.schema.js";
import { createHitlPrepareStep, detectHitlIntent } from "./hitl-router.js";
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

  const latestUserText = extractLatestUserText(promptTarget);
  const isConfirmedTurn = /^Confirmed\. Please proceed/i.test(latestUserText?.trim() ?? "");

  const rawTools = userId
    ? {
        ...aiTools,
        ...createFinanceTools(userId),
        ...createInteractionTools(currencySymbol, { isConfirmedTurn }),
        ...createNotificationTools(userId),
        ...createUserTools(userId),
        ...createMemoryTools(userId, input.conversationId),
      }
    : aiTools;

  const tools: ToolSet = withToolTimeoutAndRetry(rawTools, {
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
    "- Whenever an action deletes data or needs approval, and the user has NOT already confirmed in the latest message, look up the record first if needed and call `requestConfirmation` ONCE passing its exact UUID as `targetId` and the matching `actionType` (do NOT also call `delete*` with `confirmed: false` on the same turn).",
    "- CONFIRMATION RESUME RULE (CRITICAL): If the latest user message starts with 'Confirmed. Please proceed', the user has ALREADY clicked Confirm/Delete. NEVER call `requestConfirmation` again — even if you need to call `getTransactions` / `getIncomeSources` / `getBudgetStatus` / `getSavingsGoals` first to find the UUID, immediately execute the write/delete tool with `confirmed: true` in the same turn.",
    "- For normal replies without another interactive card, ALWAYS call `suggestQuickReplies` with 2 concise follow-up pills.",
  ].join("\n");

  const isVoiceMode = input.mode === "voice";
  const voiceModeRules = isVoiceMode
    ? [
        "",
        "VOICE MODE PERSONALITY & RESPONSE RULE (CRITICAL — ONLY FOR NEMO VOICE):",
        "- Your text will be spoken aloud directly to the user with ElevenLabs TTS. Reply in 1–2 short, lively, natural spoken sentences (max ~35 words).",
        "- PERSONALITY: Sound warm, upbeat, sharp, and like a witty money-savvy best friend — natural, charming, and never cringe.",
        "- HUMOR (ABOUT 15–20%): Weave in a clever, light-hearted joke, playful roast, or witty one-liner whenever it fits naturally (e.g., gently teasing a late-night snack run, cheering a savings win, or poking fun at subscription creep).",
        "- Use clean, everyday English — NO Gen Z slang.",
        "- Never joke about serious stress or debt; stay encouraging and supportive when the user is worried.",
        "- NEVER use markdown, bullet lists, numbered lists, tables, emojis, or URLs.",
        "- NEVER narrate tool calls, tool names, or internal steps — give only the concise spoken answer.",
        "- Do NOT list follow-up suggestions in text.",
      ].join("\n")
    : "";

  const resolvedMaxTokens =
    input.maxOutputTokens !== undefined ? input.maxOutputTokens : isVoiceMode ? 220 : undefined;

  return {
    model,
    ...promptTarget,
    tools,
    stopWhen: stepCountIs(8),
    instructions: `${input.instructions ?? DEFAULT_NEMO_INSTRUCTIONS}\nToday's date is ${todayIso}.${personalizationHint}${memoryResult.contextText}${financialContext}${strictUiRules}${voiceModeRules}`,
    ...(resolvedMaxTokens !== undefined ? { maxOutputTokens: resolvedMaxTokens } : {}),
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

  const hitlIntent =
    input.mode !== "voice" && "messages" in options
      ? detectHitlIntent(options.messages)
      : ({ kind: "none" } as const);

  const result = streamText({
    ...options,
    ...(hitlIntent.kind !== "none"
      ? { prepareStep: createHitlPrepareStep(hitlIntent, Object.keys(options.tools)) }
      : {}),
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

export async function synthesizeSpeech(input: AiSpeakRequestInput): Promise<{
  audioBase64: string;
  mediaType: string;
}> {
  if (!isAiGatewayConfigured()) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "AI Gateway is not configured on the server for text-to-speech.",
    );
  }

  const result = await generateSpeech({
    model: getSpeechModel(),
    text: input.text,
    voice: input.voice ?? DEFAULT_SPEECH_VOICE,
    outputFormat: "mp3",
  });

  return {
    audioBase64: result.audio.base64,
    mediaType: result.audio.mediaType || "audio/mpeg",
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
  const challenges = Array.isArray(profile.financialChallenges) ? profile.financialChallenges : [];
  const currentSavings = profile.currentSavings;
  const existingDebt = profile.existingDebt;
  const overallBudget =
    typeof profile.overallMonthlyBudget === "number" ? profile.overallMonthlyBudget : 0;
  const initialGoal = profile.initialSavingsGoal as
    | { title?: unknown; targetAmount?: unknown }
    | null
    | undefined;
  const hasSavingsGoal = Boolean(
    initialGoal &&
      typeof initialGoal.title === "string" &&
      initialGoal.title.trim().length > 0 &&
      typeof initialGoal.targetAmount === "number" &&
      initialGoal.targetAmount > 0,
  );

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
    ["overallMonthlyBudget", overallBudget > 0],
    [
      "existingDebt",
      typeof existingDebt === "number" && (existingDebt > 0 || resolved.has("existingDebt")),
    ],
    ["savingsGoal", hasSavingsGoal || resolved.has("savingsGoal")],
    ["financialChallenges", challenges.length > 0 || resolved.has("financialChallenges")],
  ];

  const capturedKeys = checks.filter(([, done]) => done).map(([key]) => key);
  const missingKeys = checks.filter(([, done]) => !done).map(([key]) => key);
  return { capturedKeys, missingKeys };
}

export async function extractVoiceOnboarding(input: OnboardingVoiceRequestInput, userId?: string) {
  if (!isAiGatewayConfigured()) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "AI Gateway is not configured on the server for voice onboarding.",
    );
  }

  const dbProfile = userId ? await getHydratedFinancialProfile(userId).catch(() => null) : null;
  const isEditMode = Boolean(input.isEditMode || dbProfile?.onboardingCompleted);

  const clientProfile = (input.currentProfile ?? {}) as Record<string, unknown>;
  const currentProfileRecord: Record<string, unknown> = {
    ...(dbProfile
      ? {
          ageRange: dbProfile.ageRange,
          employmentStatus: dbProfile.employmentStatus,
          occupation: dbProfile.occupation,
          currency: dbProfile.currency,
          monthlyIncome: dbProfile.monthlyIncome,
          primaryIncomeSource: dbProfile.primaryIncomeSource,
          payFrequency: dbProfile.payFrequency,
          monthlyExpenses: dbProfile.monthlyExpenses,
          currentSavings: dbProfile.currentSavings,
          existingDebt: dbProfile.existingDebt,
          financialGoals: dbProfile.financialGoals,
          financialChallenges: dbProfile.financialChallenges,
          overallMonthlyBudget: dbProfile.overallMonthlyBudget ?? undefined,
          initialSavingsGoal: dbProfile.initialSavingsGoal ?? null,
        }
      : {}),
    ...clientProfile,
  };

  const dbResolvedTrue = Object.entries(dbProfile?.resolvedFields ?? {})
    .filter(([, val]) => val === true)
    .map(([key]) => key);
  const resolvedFields = Array.from(
    new Set([...(dbResolvedTrue ?? []), ...(input.explicitlyResolvedFields ?? [])]),
  );
  const beforeStatus = getVoiceChecklistStatus(currentProfileRecord, resolvedFields);

  const prompt = isEditMode
    ? [
        "You are Nemo, a friendly personal finance assistant helping an existing user UPDATE their saved financial profile.",
        "The user already completed onboarding! DO NOT walk through the 13 onboarding questions or ask for 'missing' fields.",
        "Extract ONLY the field(s) the user explicitly asks to update or change in the latest transcript. Return null for every other field.",
        "If the user says they want to clear an optional field (`occupation`, `currentSavings`, `monthlyExpenses`, `existingDebt`, `savingsGoal`, `financialChallenges`) to none/zero, add that field to `explicitlyNoneFields` (and set `currentSavings`/`existingDebt` to `0` if applicable).",
        "If the user tries to clear a REQUIRED field (`ageRange`, `employmentStatus`, `currency`, `monthlyIncome`, `payFrequency`, `overallMonthlyBudget`) to none/empty, do NOT update it — politely explain that it is required and ask what new value they'd like instead.",
        "In `replyText`, briefly confirm the update(s) made and end with: 'Anything else you'd like to update?'",
        "Always set `isCompleteSuggestion=false` in update mode.",
        `Saved profile snapshot: ${JSON.stringify(currentProfileRecord)}`,
        `Latest user transcript: "${input.transcript}"`,
      ].join("\n\n")
    : [
        "You are Nemo, a friendly, smart personal finance onboarding assistant.",
        "Extract ALL fields explicitly stated OR clearly implied in the latest transcript. Return null for anything not mentioned or implied. Never hallucinate numbers or labels.",
        "If the transcript looks like background noise or a speech-to-text hallucination (e.g. 'post them in the comments', 'thanks for watching', 'subscribe'), extract nothing, leave explicitlyNoneFields empty, and politely re-ask the next missing question.",
        `EXACT UI CHECKLIST SYNC (SOURCE OF TRUTH): ${beforeStatus.capturedKeys.length}/13 fields are currently complete.`,
        `Already completed fields (DO NOT re-ask ANY of these): ${JSON.stringify(beforeStatus.capturedKeys)}`,
        `Remaining missing fields in EXACT order: ${JSON.stringify(beforeStatus.missingKeys)}`,
        "SMART AUTO-DERIVATION RULES (CRITICAL — DO NOT RE-ASK IMPLIED FIELDS):",
        "- 'software engineer' / 'developer' / 'manager' / 'analyst' / 'employee' / 'salaried' -> infer employmentStatus='Employed', occupation=<role>, primaryIncomeSource='Salary'.",
        "- 'freelancer' / 'freelance <role>' -> infer employmentStatus='Freelancer', occupation=<role>, primaryIncomeSource='Freelance'.",
        "- 'business owner' / 'founder' / 'shop owner' / 'entrepreneur' -> infer employmentStatus='Self-Employed', primaryIncomeSource='Business'.",
        "- 'student' / 'studying' -> infer employmentStatus='Student', occupation='Student'.",
        "- 'retired' -> infer employmentStatus='Retired'.",
        "- 'unemployed' / 'not working' -> infer employmentStatus='Unemployed'.",
        "- '50k a month' / 'per month' / 'monthly' -> infer payFrequency='monthly' (also 'per week'->'weekly', 'every 2 weeks'/'bi-weekly'->'biweekly', 'per year'/'yearly'/'annual'->'annual').",
        "- Currency words/symbols: rupees/INR/₹ -> 'INR', dollars/USD/$ -> 'USD', euros/EUR/€ -> 'EUR', pounds/GBP/£ -> 'GBP', CAD -> 'CAD', AUD -> 'AUD'.",
        "- 'save 50,000 for emergency fund' / 'trip goal 30,000' -> infer initialSavingsGoal={ title: 'Emergency Fund', targetAmount: 50000 } AND financialGoals=['Build savings'].",
        "- 'no debt' / 'debt free' / 'zero debt' -> set existingDebt=0 and add 'existingDebt' to explicitlyNoneFields.",
        "- 'no savings' / 'zero savings' -> set currentSavings=0 and add 'currentSavings' to explicitlyNoneFields.",
        "- IMPORTANT FOR monthlyExpenses: ANY single expense category (e.g. transportation, groceries, rent) marks `monthlyExpenses` as 100% COMPLETE. Never ask for additional expense categories once any expense is captured!",
        "REQUIRED-FIELD REFUSAL RULE (CRITICAL): If the user says 'none', 'skip', 'I don't want to share', or refuses ANY REQUIRED field (`ageRange`, `employmentStatus`, `currency`, `monthlyIncome`, `payFrequency`, `overallMonthlyBudget`), DO NOT mark it complete or invent a value. Politely explain that it is required so you can build their financial plan, and ask them to share a valid value.",
        "STRICT ONE-QUESTION-AT-A-TIME RULE: After extracting & auto-deriving everything from the latest transcript, pick the FIRST still-missing field from `Remaining missing fields` and ask ONE short, natural question for ONLY that field.",
        "Field definitions (13 total):",
        "1. ageRange (ask exact age: 'How old are you?' — never list brackets. Map number: <25->'18-24', 25-34->'25-34', 35-44->'35-44', 45-54->'45-54', 55+->'55+') — REQUIRED",
        "2. employmentStatus — REQUIRED (auto-derive from role when possible)",
        "3. occupation — optional ('none'/skip allowed)",
        "4. currency — REQUIRED (auto-derive from spoken currency when possible)",
        "5. monthlyIncome — REQUIRED (number > 0)",
        "6. primaryIncomeSource — optional (auto-derive from job/employment when possible)",
        "7. payFrequency — REQUIRED (auto-derive from 'a month'/'weekly'/etc.)",
        "8. currentSavings — optional (0/'none' allowed)",
        "9. monthlyExpenses — optional (any 1 category or 'none'/skip allowed)",
        "10. overallMonthlyBudget (e.g. 'What overall monthly spending budget would you like to aim for?') — REQUIRED (must be a positive number > 0, NEVER skip or add to explicitlyNoneFields)",
        "11. existingDebt (e.g. 'Do you have any existing debt or loans? You can say none.') — optional (0/'none' allowed)",
        "12. savingsGoal (e.g. 'Would you like to set a first savings goal with a target amount, like an emergency fund? You can say none.') — optional ('none'/skip allowed)",
        "13. financialChallenges (e.g. 'Do you face any challenges managing your finances? You can say none.') — optional ('none'/skip allowed)",
        "NEGATIVE / NONE / SKIP RULE: Add a field to `explicitlyNoneFields` ONLY if the user EXPLICITLY answered that field as none/nothing/zero/skip in the LATEST transcript. Never mark an unasked field as none. Never include required fields (`ageRange`, `currency`, `monthlyIncome`, `overallMonthlyBudget`) in `explicitlyNoneFields`.",
        "If ALL 13 fields are now complete after this transcript, set isCompleteSuggestion=true and set replyText to: 'All profile details are captured! Tap Continue below to finish setup (or Upload PDF to import a bank statement).'",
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
  if (output.existingDebt !== null) {
    extractedFields.existingDebt = output.existingDebt;
  } else if (noneFields.includes("existingDebt")) {
    extractedFields.existingDebt = 0;
  }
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
  if (output.overallMonthlyBudget !== null && output.overallMonthlyBudget > 0) {
    extractedFields.overallMonthlyBudget = output.overallMonthlyBudget;
  }
  if (output.initialSavingsGoal && output.initialSavingsGoal.targetAmount > 0) {
    extractedFields.initialSavingsGoal = output.initialSavingsGoal;
  }

  const expenseEntries = Object.entries(output.monthlyExpenses).filter(
    ([, val]) => typeof val === "number" && val >= 0,
  );
  if (expenseEntries.length > 0) {
    extractedFields.monthlyExpenses = Object.fromEntries(expenseEntries);
  }

  // Deterministic post-extraction sync so server response always matches the 13/13 UI checklist.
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
      ...(typeof extractedFields.existingDebt === "number" ? ["existingDebt"] : []),
    ]),
  );
  const afterStatus = getVoiceChecklistStatus(mergedProfile, mergedResolved);
  const resolvedFlagsMap: Record<string, boolean> = {};
  for (const key of afterStatus.capturedKeys) {
    resolvedFlagsMap[key] = true;
  }

  // Persist resolved flags (and Edit Mode budget/goal updates) directly on the server
  // so both old APKs and new APKs retain every answered / "none" state across restarts.
  if (userId) {
    try {
      await saveOnboardingProgress(userId, {
        resolvedFields: resolvedFlagsMap,
      });
      if (isEditMode) {
        if (typeof extractedFields.overallMonthlyBudget === "number") {
          await upsertBudget(userId, {
            category: "overall",
            monthlyLimit: extractedFields.overallMonthlyBudget,
          });
        }
        const newGoal = extractedFields.initialSavingsGoal as
          | { title: string; targetAmount: number }
          | undefined;
        if (newGoal && newGoal.targetAmount > 0) {
          await createGoal(userId, {
            title: newGoal.title,
            targetAmount: newGoal.targetAmount,
            currentAmount: 0,
          });
        }
      }
    } catch (persistErr) {
      console.warn("[VoiceOnboarding] Failed to persist resolvedFields:", persistErr);
    }
  }

  const isAllComplete = !isEditMode && afterStatus.missingKeys.length === 0;

  return {
    extractedFields,
    noneFields,
    resolvedFields: resolvedFlagsMap,
    capturedCount: afterStatus.capturedKeys.length,
    remainingKeys: afterStatus.missingKeys,
    replyText: isAllComplete
      ? "All profile details are captured! Tap Continue below to finish setup (or Upload PDF to import a bank statement)."
      : output.replyText,
    isCompleteSuggestion: isAllComplete,
  };
}

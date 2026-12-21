import {
  convertToModelMessages,
  generateText,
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
  createUserTools,
  DEFAULT_AI_MODEL_ID,
  getDefaultModel,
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
  onboardingVoiceExtractionSchema,
  type OnboardingVoiceRequestInput,
} from "./onboarding-voice.schema.js";

const modelMessagesArraySchema = z.array(modelMessageSchema).min(1);
const MAX_HISTORY_MESSAGES = 30;
const EARLY_PERSONALIZATION_THRESHOLD = 10;

const DEFAULT_NEMO_INSTRUCTIONS = [
  "You are Nemo, a friendly, clear, and practical AI personal finance companion.",
  "Help users understand and actively manage their spending, income, budgets, savings goals, profile, and app settings.",
  "You have full read and write access to the user's account via tools: `createTransaction`, `updateTransaction`, `deleteTransaction`, `getIncomeSources`, `createIncome`, `updateIncome`, `deleteIncome`, `upsertBudget`, `deleteBudget`, `createGoal`, `updateGoal`, `contributeToGoal`, `deleteGoal`, `updateFinancialProfile`, `getAppSettings`, `updateAppSettings`, and `updateDisplayName`, plus interactive UI tools `requestConfirmation` and `requestSelection`.",
  "When the user gives a clear, unambiguous, low-risk request (e.g. 'log 100 for chips'), execute the appropriate tool directly. Prefer a single batched tool call over repeated calls (e.g., omit `category` in `getTransactions` to inspect all categories at once, and pass `items` to `upsertBudget` when setting budgets for multiple categories).",
  "HUMAN-IN-THE-LOOP CONFIRMATION (MANDATORY): NEVER ask for confirmation, permission, or yes/no approval in plain text (never write 'Should I proceed?', 'Would you like me to...?', or 'Are you sure?'). Whenever an action needs user approval—including ALL deletes (`deleteTransaction`, `deleteIncome`, `deleteBudget`, `deleteGoal`), updating or replacing existing budgets/goals/settings, high-value or ambiguous transactions, bulk edits, or whenever you want to confirm before acting—you MUST call `requestConfirmation` first and wait for the user's Confirm button click before executing the write tool. For deletes, also use `confirmed: false` first and only pass `confirmed: true` after `requestConfirmation` is confirmed.",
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

async function buildGenerationOptions(input: AiTextRequestInput, userId?: string) {
  const model = getDefaultModel();
  const promptTarget = await resolvePromptTarget(input);
  const [financialContext, memoryResult] = userId
    ? await Promise.all([buildUserFinancialContext(userId), buildUserMemoryContext(userId)])
    : ["", { contextText: "", count: 0 }];

  const rawTools = userId
    ? {
        ...aiTools,
        ...createFinanceTools(userId),
        ...createInteractionTools(),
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
      ? "\nPERSONALIZATION GUIDANCE: You are still getting to know this user. At the end of your reply, when natural, ask ONE brief, relevant follow-up question related to what they just asked or shared so the conversation keeps flowing and you can learn their preferences, goals, or habits."
      : "";

  return {
    model,
    ...promptTarget,
    tools,
    stopWhen: stepCountIs(8),
    instructions: `${input.instructions ?? DEFAULT_NEMO_INSTRUCTIONS}\nToday's date is ${todayIso}.${personalizationHint}${memoryResult.contextText}${financialContext}`,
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
  };
}

export async function generateAiText(input: AiTextRequestInput, userId?: string) {
  const options = await buildGenerationOptions(input, userId);
  const result = await generateText(options);

  return {
    text: result.text,
    model: DEFAULT_AI_MODEL_ID,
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

      if (userId && latestUserText && text.trim()) {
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

export async function extractVoiceOnboarding(input: OnboardingVoiceRequestInput) {
  if (!isAiGatewayConfigured()) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "AI Gateway is not configured on the server for voice onboarding.",
    );
  }

  const prompt = [
    "You are Nemo, a friendly personal finance onboarding assistant.",
    "The user is speaking naturally to fill out their financial profile. Extract ONLY the fields explicitly stated or clearly implied in the latest transcript.",
    "Return null for any field not mentioned in this transcript. Do not guess or invent numbers.",
    "If the transcript looks like background noise or a speech-to-text hallucination (e.g. 'post them in the comments', 'thanks for watching', 'subscribe'), extract nothing and politely re-ask the next missing question.",
    "ONE-QUESTION-AT-A-TIME RULE (CRITICAL): Never ask broad or multiple questions at once. Look at Current profile snapshot + newly extracted fields, pick the FIRST missing item in this exact order, and ask ONE short, specific question for it:",
    "1. Personal info (ageRange, employmentStatus, occupation)",
    "2. Currency & Income (currency — ALWAYS ask which default currency they use, e.g. INR/rupees, USD/dollars, EUR/euros, GBP/pounds, CAD, AUD, if currency is missing or null in Current profile snapshot; plus monthlyIncome, primaryIncomeSource, payFrequency)",
    "3. Current Savings (currentSavings — if they say none/zero, extract 0)",
    "4. Financial Goals (financialGoals)",
    "5. Financial Challenges (financialChallenges — ALWAYS ask about their financial challenges/struggles if financialChallenges is empty in Current profile snapshot!)",
    "6. Monthly Expenses (monthlyExpenses — ask for their main monthly expenses like rent/groceries if monthlyExpenses is empty)",
    "For currency, map spoken currency names or symbols to ISO codes: rupees/INR/₹ -> INR, dollars/USD/$ -> USD, euros/EUR/€ -> EUR, pounds/GBP/£ -> GBP, Canadian dollars/CAD -> CAD, Australian dollars/AUD -> AUD.",
    "For financialGoals, prefer matching these labels when applicable: 'Build savings', 'Reduce unnecessary spending', 'Manage monthly expenses', 'Reduce debt', 'Save for a major purchase', 'Improve overall financial wellness'.",
    "For financialChallenges, ALWAYS extract any money difficulty/problem/struggle the user mentions, mapping to these labels when applicable (or keeping a concise label if custom): 'Difficulty saving money', 'Spending more than planned', 'Not knowing how to allocate a paycheck', 'Difficulty managing expenses', 'Not having a clear financial plan'.",
    "Set isCompleteSuggestion=true ONLY when ALL of these are captured: ageRange, employmentStatus, occupation, currency (non-empty), monthlyIncome, primaryIncomeSource, payFrequency, currentSavings (not null/missing), financialGoals (non-empty), financialChallenges (non-empty), AND monthlyExpenses (at least one category).",
    "When isCompleteSuggestion=true, set replyText to: 'Your profile is all set! Tap Upload PDF below to import your bank statement, or tap Continue to proceed.'",
    `Current profile snapshot: ${JSON.stringify(input.currentProfile ?? {})}`,
    `Latest user transcript: "${input.transcript}"`,
  ].join("\n\n");

  const { output } = await generateText({
    model: getDefaultModel(),
    output: Output.object({ schema: onboardingVoiceExtractionSchema }),
    prompt,
    temperature: 0.2,
  });

  const extractedFields: Record<string, unknown> = {};
  if (output.ageRange) extractedFields.ageRange = output.ageRange;
  if (output.employmentStatus) extractedFields.employmentStatus = output.employmentStatus;
  if (output.occupation) extractedFields.occupation = output.occupation;
  if (output.currency) extractedFields.currency = output.currency;
  if (output.monthlyIncome !== null) extractedFields.monthlyIncome = output.monthlyIncome;
  if (output.primaryIncomeSource) extractedFields.primaryIncomeSource = output.primaryIncomeSource;
  if (output.payFrequency) extractedFields.payFrequency = output.payFrequency;
  if (output.currentSavings !== null) extractedFields.currentSavings = output.currentSavings;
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

  return {
    extractedFields,
    replyText: output.replyText,
    isCompleteSuggestion: output.isCompleteSuggestion,
  };
}

import {
  convertToModelMessages,
  generateText,
  type ModelMessage,
  modelMessageSchema,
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
} from "../../ai/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { enqueueMemoryExtraction } from "../../queues/memory.queue.js";
import { appendConversationMessage } from "../conversations/conversations.service.js";
import { getFinanceSummary, getOrCreateFinancialProfile } from "../finance/finance.service.js";
import { buildUserMemoryContext } from "../memory/memory.service.js";
import type { AiTextRequestInput } from "./ai.schema.js";

const modelMessagesArraySchema = z.array(modelMessageSchema).min(1);
const MAX_HISTORY_MESSAGES = 30;
const EARLY_PERSONALIZATION_THRESHOLD = 10;

const DEFAULT_NEMO_INSTRUCTIONS = [
  "You are Nemo, a friendly, clear, and practical AI personal finance companion.",
  "Help users understand and actively manage their spending, income, budgets, savings goals, profile, and app settings.",
  "You have full read and write access to the user's account via tools: `createTransaction`, `updateTransaction`, `deleteTransaction`, `getIncomeSources`, `createIncome`, `updateIncome`, `deleteIncome`, `upsertBudget`, `deleteBudget`, `createGoal`, `updateGoal`, `contributeToGoal`, `deleteGoal`, `updateFinancialProfile`, `getAppSettings`, `updateAppSettings`, and `updateDisplayName`, plus interactive UI tools `requestConfirmation` and `requestSelection`.",
  "When the user asks you to log an expense/income, set a budget, create/contribute to a goal, or change settings (like currency or notifications), execute the appropriate tool directly unless confirmation is requested or the change is sensitive/destructive. Prefer a single batched tool call over repeated calls (e.g., omit `category` in `getTransactions` to inspect all categories at once, and pass `items` to `upsertBudget` when setting budgets for multiple categories).",
  "HUMAN-IN-THE-LOOP CONFIRMATION: Whenever you need user confirmation before acting—including destructive deletes, sensitive/high-value/bulk edits, or whenever the user explicitly asks you to confirm first—NEVER ask for confirmation in plain text alone, and NEVER execute the write tool (`upsertBudget`, `createTransaction`, `updateTransaction`, etc.) in the same turn. ALWAYS call `requestConfirmation` first and wait for the user's Confirm button click before executing the action. For `deleteTransaction`, `deleteIncome`, `deleteBudget`, and `deleteGoal`, also use `confirmed: false` first and only call with `confirmed: true` after the user confirms.",
  "DYNAMIC MULTI-OPTION SELECTION: Whenever you need the user to pick from choices (e.g., choosing a category, picking which record to modify, selecting budget actions, or choosing single/multiple preferences), ALWAYS call `requestSelection` (`single` or `multiple` mode) with 2-8 clear options instead of listing options in plain text.",
  "INTERACTIVE TURN RULE: When you call `requestSelection` or `requestConfirmation`, the user has NOT answered yet—the interactive card is only just being displayed to them. Keep your accompanying text to ONE brief sentence introducing the card (e.g. 'Select the categories below:'), and NEVER assume or invent what the user selected or confirmed.",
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

  const tools = userId
    ? {
        ...aiTools,
        ...createFinanceTools(userId),
        ...createInteractionTools(),
        ...createUserTools(userId),
        ...createMemoryTools(userId, input.conversationId),
      }
    : aiTools;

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

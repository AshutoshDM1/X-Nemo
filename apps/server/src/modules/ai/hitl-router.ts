import type { ModelMessage, PrepareStepFunction, ToolSet } from "ai";

export type HitlDomain = "transaction" | "income" | "budget" | "goal";

export type HitlIntent =
  | { kind: "confirmed" }
  | { kind: "cancelled" }
  | { kind: "delete_ambiguous"; domain: HitlDomain | null }
  | { kind: "delete_needs_confirmation"; domain: HitlDomain | null; hasUuid: boolean }
  | { kind: "quick_transaction" }
  | { kind: "amount_input" }
  | { kind: "visual_budget" }
  | { kind: "none" };

const BLOCKING_UI_TOOLS = new Set([
  "requestSelection",
  "requestConfirmation",
  "requestAmountInput",
  "requestQuickTransaction",
]);

const DESTRUCTIVE_TOOLS = new Set([
  "deleteTransaction",
  "deleteIncome",
  "deleteBudget",
  "deleteGoal",
]);

const LOOKUP_TOOL_BY_DOMAIN: Record<HitlDomain, string> = {
  transaction: "getTransactions",
  income: "getIncomeSources",
  budget: "getBudgetStatus",
  goal: "getSavingsGoals",
};

const ALL_LOOKUP_TOOLS = [
  "getTransactions",
  "getIncomeSources",
  "getBudgetStatus",
  "getSavingsGoals",
] as const;

const UUID_REGEX = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const DELETE_VERB_REGEX = /\b(delete|remove|erase|clear|drop|undo)\b/i;
const CONFIRM_PREFIX_REGEX = /^Confirmed\. Please proceed/i;
const CANCEL_PREFIX_REGEX = /^Cancelled\. Do not proceed/i;
const SELECTED_PREFIX_REGEX = /^Selected for "([^"]+)":\s*(.+)$/i;
const ENTERED_AMOUNT_REGEX = /^Entered amount for "/i;
const LOG_CONTROL_REGEX = /^Log (expense|income) of /i;

function extractMessageText(message: ModelMessage | undefined): string {
  if (!message) return "";
  if (typeof message.content === "string") return message.content;
  if (!Array.isArray(message.content)) return "";
  return message.content
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

function detectDomain(text: string): HitlDomain | null {
  if (/\b(transaction|transactions|expense|expenses|spending|purchase|payment)\b/i.test(text)) {
    return "transaction";
  }
  if (/\b(income|incomes|salary|paycheck)\b/i.test(text)) {
    return "income";
  }
  if (/\b(budget|budgets|limit|limits)\b/i.test(text)) {
    return "budget";
  }
  if (/\b(goal|goals|savings target)\b/i.test(text)) {
    return "goal";
  }
  return null;
}

function hasSpecificRecordReference(text: string): boolean {
  if (UUID_REGEX.test(text)) return true;
  if (/\d+(?:\.\d+)?/.test(text)) return true;
  if (/["'₹$€£]/.test(text)) return true;
  return false;
}

/**
 * Classifies the user's latest turn (using recent conversation context) into a
 * deterministic HITL routing intent in <0.1ms with zero extra LLM calls.
 */
export function detectHitlIntent(messages: ModelMessage[]): HitlIntent {
  const userMessages = messages.filter((m) => m.role === "user");
  const latestMsg = userMessages[userMessages.length - 1];
  const latestText = extractMessageText(latestMsg).trim();
  if (!latestText) return { kind: "none" };

  if (CONFIRM_PREFIX_REGEX.test(latestText)) {
    return { kind: "confirmed" };
  }
  if (CANCEL_PREFIX_REGEX.test(latestText)) {
    return { kind: "cancelled" };
  }
  if (ENTERED_AMOUNT_REGEX.test(latestText) || LOG_CONTROL_REGEX.test(latestText)) {
    return { kind: "none" };
  }

  const prevUserText =
    userMessages.length >= 2
      ? extractMessageText(userMessages[userMessages.length - 2]).trim()
      : "";

  const selectedMatch = latestText.match(SELECTED_PREFIX_REGEX);
  if (selectedMatch) {
    const selectionTitle = selectedMatch[1] ?? "";
    const contextText = `${selectionTitle} ${prevUserText}`;
    if (DELETE_VERB_REGEX.test(contextText)) {
      return {
        kind: "delete_needs_confirmation",
        domain: detectDomain(contextText) ?? "transaction",
        hasUuid: UUID_REGEX.test(latestText),
      };
    }
    if (/\b(budget|contribute|contribution|goal)\b/i.test(contextText) && !/\d/.test(latestText)) {
      return { kind: "amount_input" };
    }
    return { kind: "none" };
  }

  if (DELETE_VERB_REGEX.test(latestText)) {
    const domain = detectDomain(latestText) ?? detectDomain(prevUserText);
    // e.g. "delete one more transaction", "remove a transaction", "delete an expense"
    const isAmbiguousCount = /\b(a|an|one|another|one more|some|any|recent)\b/i.test(latestText);
    if (!hasSpecificRecordReference(latestText) && isAmbiguousCount) {
      return { kind: "delete_ambiguous", domain: domain ?? "transaction" };
    }
    if (!hasSpecificRecordReference(latestText) && domain) {
      return { kind: "delete_ambiguous", domain };
    }
    return {
      kind: "delete_needs_confirmation",
      domain,
      hasUuid: UUID_REGEX.test(latestText),
    };
  }

  if (
    /\b(log|add|record)\b/i.test(latestText) &&
    /\b(transaction|expense|spending|income)\b/i.test(latestText) &&
    !/\d/.test(latestText)
  ) {
    return { kind: "quick_transaction" };
  }

  if (
    (/\b(set|create|update|change)\b.*\b(budget)\b/i.test(latestText) ||
      /\b(contribute|add money)\b.*\b(goal)\b/i.test(latestText)) &&
    !/\d/.test(latestText) &&
    !/\b(a category|one of my|choose|pick|select)\b/i.test(latestText)
  ) {
    return { kind: "amount_input" };
  }

  if (
    /\b(visual|breakdown|chart|progress)\b/i.test(latestText) &&
    /\b(budget|budgets|spending|expenses)\b/i.test(latestText)
  ) {
    return { kind: "visual_budget" };
  }

  return { kind: "none" };
}

type ExecutedStep = {
  toolCalls?: ReadonlyArray<{ toolName: string }>;
  toolResults?: ReadonlyArray<{ toolName: string; output?: unknown }>;
};

function hasToolExecuted(steps: ReadonlyArray<ExecutedStep>, toolName: string): boolean {
  return steps.some((step) => step.toolCalls?.some((call) => call.toolName === toolName));
}

function hasAnyBlockingUiToolExecuted(steps: ReadonlyArray<ExecutedStep>): boolean {
  return steps.some((step) => step.toolCalls?.some((call) => BLOCKING_UI_TOOLS.has(call.toolName)));
}

function extractItemCountFromOutput(output: unknown): number | null {
  if (!output || typeof output !== "object") return null;
  const record = output as Record<string, unknown>;
  if (typeof record.count === "number") return record.count;
  if (typeof record.totalBudgets === "number") return record.totalBudgets;
  for (const key of ["transactions", "incomes", "budgets", "goals", "expenseBreakdown"] as const) {
    const val = record[key];
    if (Array.isArray(val)) return val.length;
  }
  return null;
}

function getLatestLookupResult(
  steps: ReadonlyArray<ExecutedStep>,
  targetTools: ReadonlyArray<string>,
): { toolName: string; count: number | null } | null {
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    const results = steps[i]?.toolResults ?? [];
    for (let j = results.length - 1; j >= 0; j -= 1) {
      const res = results[j];
      if (targetTools.includes(res.toolName)) {
        return {
          toolName: res.toolName,
          count: extractItemCountFromOutput(res.output),
        };
      }
    }
  }
  return null;
}

/**
 * Creates a Vercel AI SDK `prepareStep` router node that guarantees the right
 * interactive HITL tool runs automatically without requiring users to name tools.
 */
export function createHitlPrepareStep(
  intent: HitlIntent,
  availableToolNames: ReadonlyArray<string>,
): PrepareStepFunction<ToolSet> {
  const availableSet = new Set(availableToolNames);
  const filterAvailable = (names: ReadonlyArray<string>) =>
    names.filter((name) => availableSet.has(name));

  return ({ steps }) => {
    const typedSteps = steps as unknown as ReadonlyArray<ExecutedStep>;

    // Rule 0: Once any blocking UI card runs on this turn, disallow further tool calls
    // so the model cleanly writes 1 short intro sentence without duplicate cards.
    if (hasAnyBlockingUiToolExecuted(typedSteps)) {
      return { toolChoice: "none" };
    }

    if (intent.kind === "confirmed") {
      // Never allow re-confirmation or extra UI prompts when user already clicked Confirm.
      const allowed = availableToolNames.filter((name) => !BLOCKING_UI_TOOLS.has(name));
      return {
        activeTools: allowed,
      };
    }

    if (intent.kind === "cancelled") {
      // Never run destructive tools or re-prompt when user cancelled.
      const allowed = availableToolNames.filter(
        (name) => !DESTRUCTIVE_TOOLS.has(name) && !BLOCKING_UI_TOOLS.has(name),
      );
      return {
        activeTools: allowed,
      };
    }

    if (intent.kind === "delete_ambiguous") {
      const lookupTools = intent.domain
        ? filterAvailable([LOOKUP_TOOL_BY_DOMAIN[intent.domain]])
        : filterAvailable(ALL_LOOKUP_TOOLS);
      const lookupRes = getLatestLookupResult(typedSteps, lookupTools);

      if (!lookupRes && lookupTools.length > 0) {
        if (lookupTools.length === 1) {
          return {
            toolChoice: { type: "tool", toolName: lookupTools[0] },
            activeTools: lookupTools,
          };
        }
        return {
          toolChoice: "required",
          activeTools: lookupTools,
        };
      }

      if (lookupRes) {
        // requestSelection requires >= 2 options; branch safely on 0 / 1 / 2+.
        if (lookupRes.count === 0) {
          return { toolChoice: "none" };
        }
        if (lookupRes.count === 1 && availableSet.has("requestConfirmation")) {
          return {
            toolChoice: { type: "tool", toolName: "requestConfirmation" },
            activeTools: ["requestConfirmation"],
          };
        }
        if (availableSet.has("requestSelection")) {
          return {
            toolChoice: { type: "tool", toolName: "requestSelection" },
            activeTools: ["requestSelection"],
          };
        }
      }
    }

    if (intent.kind === "delete_needs_confirmation") {
      const lookupTools = intent.domain
        ? filterAvailable([LOOKUP_TOOL_BY_DOMAIN[intent.domain]])
        : filterAvailable(ALL_LOOKUP_TOOLS);
      const lookupRes = getLatestLookupResult(typedSteps, lookupTools);

      if (!intent.hasUuid && !lookupRes && lookupTools.length > 0) {
        if (lookupTools.length === 1) {
          return {
            toolChoice: { type: "tool", toolName: lookupTools[0] },
            activeTools: lookupTools,
          };
        }
        return {
          toolChoice: "required",
          activeTools: lookupTools,
        };
      }

      if (lookupRes?.count === 0) {
        return { toolChoice: "none" };
      }

      if (availableSet.has("requestConfirmation")) {
        return {
          toolChoice: { type: "tool", toolName: "requestConfirmation" },
          activeTools: ["requestConfirmation"],
        };
      }
    }

    if (intent.kind === "quick_transaction") {
      if (typedSteps.length === 0 && availableSet.has("requestQuickTransaction")) {
        return {
          toolChoice: { type: "tool", toolName: "requestQuickTransaction" },
          activeTools: ["requestQuickTransaction"],
        };
      }
    }

    if (intent.kind === "amount_input") {
      if (typedSteps.length === 0 && availableSet.has("requestAmountInput")) {
        return {
          toolChoice: { type: "tool", toolName: "requestAmountInput" },
          activeTools: ["requestAmountInput"],
        };
      }
    }

    if (intent.kind === "visual_budget") {
      const budgetLookups = filterAvailable(["getBudgetStatus", "getFinancialSummary"]);
      const lookupRes = getLatestLookupResult(typedSteps, budgetLookups);
      if (!lookupRes && budgetLookups.length > 0) {
        return {
          toolChoice: "required",
          activeTools: budgetLookups,
        };
      }
      if (
        lookupRes &&
        (lookupRes.count === null || lookupRes.count > 0) &&
        !hasToolExecuted(typedSteps, "showFinancialVisualCard") &&
        availableSet.has("showFinancialVisualCard")
      ) {
        return {
          toolChoice: { type: "tool", toolName: "showFinancialVisualCard" },
          activeTools: ["showFinancialVisualCard"],
        };
      }
    }

    return {};
  };
}

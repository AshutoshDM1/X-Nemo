import { tool } from "ai";
import { z } from "zod";

const selectionOptionSchema = z.object({
  id: z.string().min(1).max(60).describe("Short unique identifier for this option."),
  label: z.string().min(1).max(80).describe("Concise label shown on the selectable option."),
  description: z
    .string()
    .max(140)
    .optional()
    .describe("Optional short helper text shown under the option label."),
});

/**
 * Interactive UI tools for Human-in-the-Loop (HITL) confirmations and dynamic
 * single/multi-option selections rendered directly inside the mobile chat.
 */
export function createInteractionTools(
  defaultCurrencySymbol = "$",
  options?: { isConfirmedTurn?: boolean },
) {
  const isConfirmedTurn = options?.isConfirmedTurn === true;

  return {
    requestConfirmation: tool({
      description:
        "Show an interactive Confirm / Cancel card in the chat UI and wait for the user's decision. MANDATORY: Call this instead of asking any yes/no or confirmation question in plain text (such as 'Are you sure?', 'Would you like me to proceed?', 'Should I go ahead?') whenever an action deletes data, modifies/replaces budgets or goals or settings, logs a high-value or ambiguous transaction, or whenever user approval is needed. For delete/update confirmations on existing records, ALWAYS pass the exact record UUID as `targetId` (plus `actionType`).",
      inputSchema: z.object({
        title: z
          .string()
          .min(2)
          .max(60)
          .describe("Short card title (e.g. 'Confirm expense', 'Delete budget')."),
        message: z
          .string()
          .min(4)
          .max(240)
          .describe("Clear 1-2 sentence summary of the exact action awaiting confirmation."),
        actionSummary: z
          .string()
          .min(4)
          .max(200)
          .describe("Concise action description used when resuming after confirmation."),
        actionType: z
          .enum([
            "delete_transaction",
            "delete_income",
            "delete_budget",
            "delete_goal",
            "update",
            "other",
          ])
          .optional()
          .describe("Type of action awaiting confirmation."),
        targetId: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe(
            "Exact UUID of the target record from the lookup tool (e.g. transactionId, incomeId, budgetId, goalId). ALWAYS pass this for delete/update confirmations.",
          ),
        confirmLabel: z
          .string()
          .min(1)
          .max(24)
          .optional()
          .describe("Optional label for the confirm button (defaults to 'Confirm')."),
        cancelLabel: z
          .string()
          .min(1)
          .max(24)
          .optional()
          .describe("Optional label for the cancel button (defaults to 'Cancel')."),
        tone: z
          .enum(["default", "destructive"])
          .optional()
          .describe("Use 'destructive' for deletes/removals and 'default' for additions/updates."),
      }),
      execute: async ({
        title,
        message,
        actionSummary,
        actionType,
        targetId,
        confirmLabel,
        cancelLabel,
        tone,
      }) => {
        if (isConfirmedTurn) {
          return {
            uiType: "confirmation_already_granted" as const,
            requiresConfirmation: false,
            message:
              "The user ALREADY clicked Confirm in the latest message. Do NOT ask for confirmation again — look up the UUID if missing and immediately execute the write/delete tool with confirmed=true.",
          };
        }

        return {
          uiType: "confirmation" as const,
          requiresConfirmation: true,
          title,
          message,
          actionSummary,
          ...(actionType ? { actionType } : {}),
          ...(targetId ? { targetId } : {}),
          confirmLabel: confirmLabel ?? "Confirm",
          cancelLabel: cancelLabel ?? "Cancel",
          tone: tone ?? "default",
        };
      },
    }),

    requestSelection: tool({
      description:
        "Show an interactive single-select or multi-select option card in the chat UI so the user can tap options and send their choice back. Use this instead of listing choices in plain text whenever the user should pick from 2-8 options.",
      inputSchema: z.object({
        title: z
          .string()
          .min(2)
          .max(80)
          .describe("Short prompt title (e.g. 'Choose a category', 'Pick actions to take')."),
        description: z
          .string()
          .max(160)
          .optional()
          .describe("Optional short helper line explaining the selection."),
        selectionMode: z
          .enum(["single", "multiple"])
          .describe(
            "Use 'single' for one choice or 'multiple' when several options can be picked.",
          ),
        options: z
          .array(selectionOptionSchema)
          .min(2)
          .max(8)
          .describe("Between 2 and 8 selectable options."),
        submitLabel: z
          .string()
          .min(1)
          .max(24)
          .optional()
          .describe("Optional submit button label (defaults to 'Send')."),
      }),
      execute: async ({ title, description, selectionMode, options, submitLabel }) => ({
        uiType: "selection" as const,
        requiresSelection: true,
        title,
        description,
        selectionMode,
        options,
        submitLabel: submitLabel ?? "Send",
      }),
    }),

    suggestQuickReplies: tool({
      description:
        "Attach 2-3 concise tap-to-send follow-up option pills below your reply so the user can keep the conversation going with one tap. Call this at the end of normal replies (do NOT call it on the same turn as requestConfirmation or requestSelection).",
      inputSchema: z.object({
        options: z
          .array(z.string().trim().min(2).max(48))
          .min(2)
          .max(3)
          .describe(
            "2 to 3 short, natural follow-up user prompts (e.g. 'Check my budgets', 'Log an expense').",
          ),
      }),
      execute: async ({ options }) => ({
        uiType: "quick_replies" as const,
        quickReplies: options,
      }),
    }),

    requestAmountInput: tool({
      description:
        "Show an interactive preset-amount + numeric input card in the chat UI when the user wants to set a budget, contribute to a goal, or enter an amount without having specified the number yet.",
      inputSchema: z.object({
        title: z
          .string()
          .min(2)
          .max(80)
          .describe("Short prompt title (e.g. 'Set grocery budget')."),
        description: z.string().max(160).optional(),
        currencySymbol: z.string().min(1).max(4).default(defaultCurrencySymbol),
        presets: z
          .array(z.number().positive())
          .min(2)
          .max(4)
          .describe("2 to 4 realistic preset amounts in the user's currency."),
        submitLabel: z.string().min(1).max(24).optional(),
      }),
      execute: async ({ title, description, currencySymbol, presets, submitLabel }) => ({
        uiType: "amount_input" as const,
        requiresAmountInput: true,
        title,
        description,
        currencySymbol,
        presets,
        submitLabel: submitLabel ?? "Submit",
      }),
    }),

    showFinancialVisualCard: tool({
      description:
        "Render a visual progress-bar / category-breakdown card inside the chat when showing monthly budgets or top spending categories.",
      inputSchema: z.object({
        title: z.string().min(2).max(80),
        subtitle: z.string().max(120).optional(),
        mode: z.enum(["budgets", "breakdown"]),
        currencySymbol: z.string().min(1).max(4).default(defaultCurrencySymbol),
        items: z
          .array(
            z.object({
              label: z.string().min(1).max(60),
              amount: z.number().min(0),
              limit: z.number().positive().optional(),
              percentage: z.number().min(0).max(1000).optional(),
              isOver: z.boolean().optional(),
            }),
          )
          .min(1)
          .max(8),
      }),
      execute: async ({ title, subtitle, mode, currencySymbol, items }) => ({
        uiType: "visual_card" as const,
        visualCard: {
          title,
          subtitle,
          mode,
          currencySymbol,
          items,
        },
      }),
    }),

    requestQuickTransaction: tool({
      description:
        "Show a compact inline transaction form card (Expense/Income, Amount, Category, Description) in the chat when the user asks to log a transaction without giving all details.",
      inputSchema: z.object({
        title: z.string().min(2).max(80).default("Log a transaction"),
        defaultType: z.enum(["expense", "income"]).optional().default("expense"),
        defaultCategory: z.string().max(40).optional(),
        defaultDescription: z.string().max(120).optional(),
        currencySymbol: z.string().min(1).max(4).default(defaultCurrencySymbol),
      }),
      execute: async ({
        title,
        defaultType,
        defaultCategory,
        defaultDescription,
        currencySymbol,
      }) => ({
        uiType: "quick_transaction" as const,
        requiresQuickTransaction: true,
        title,
        defaultType,
        defaultCategory: defaultCategory ?? "groceries",
        defaultDescription: defaultDescription ?? "",
        currencySymbol,
      }),
    }),
  };
}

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
export function createInteractionTools() {
  return {
    requestConfirmation: tool({
      description:
        "Show an interactive Confirm / Cancel card in the chat UI and wait for the user's decision. MANDATORY: Call this instead of asking any yes/no or confirmation question in plain text (such as 'Are you sure?', 'Would you like me to proceed?', 'Should I go ahead?') whenever an action deletes data, modifies/replaces budgets or goals or settings, logs a high-value or ambiguous transaction, or whenever user approval is needed.",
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
      execute: async ({ title, message, actionSummary, confirmLabel, cancelLabel, tone }) => ({
        uiType: "confirmation" as const,
        requiresConfirmation: true,
        title,
        message,
        actionSummary,
        confirmLabel: confirmLabel ?? "Confirm",
        cancelLabel: cancelLabel ?? "Cancel",
        tone: tone ?? "default",
      }),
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
  };
}

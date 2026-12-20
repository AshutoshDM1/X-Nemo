import { tool } from "ai";
import { z } from "zod";
import { getOrCreateFinancialProfile } from "../../modules/finance/finance.service.js";
import {
  getOrCreateUserPreferences,
  updateUserName,
  updateUserPreferences,
} from "../../modules/user/user.service.js";

/**
 * Creates user-scoped tools for reading and updating app settings, currency, and display name.
 */
export function createUserTools(userId: string) {
  return {
    getAppSettings: tool({
      description:
        "Get the user's current app settings (currency, notifications, budget/goal/spending alerts, AI tips) and financial profile basics.",
      inputSchema: z.object({}),
      execute: async () => {
        const [prefs, profile] = await Promise.all([
          getOrCreateUserPreferences(userId),
          getOrCreateFinancialProfile(userId),
        ]);
        return {
          currency: prefs.currency,
          notificationsEnabled: prefs.notificationsEnabled,
          budgetReminders: prefs.budgetReminders,
          goalReminders: prefs.goalReminders,
          spendingAlerts: prefs.spendingAlerts,
          monthlySummary: prefs.monthlySummary,
          aiTipsEnabled: prefs.aiTipsEnabled,
          employmentStatus: profile.employmentStatus,
          occupation: profile.occupation,
          payFrequency: profile.payFrequency,
        };
      },
    }),

    updateAppSettings: tool({
      description:
        "Update the user's app settings such as default display currency (USD, INR, EUR, GBP, CAD, AUD), notification preferences, or Smart AI tips.",
      inputSchema: z.object({
        currency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]).optional(),
        notificationsEnabled: z.boolean().optional(),
        budgetReminders: z.boolean().optional(),
        goalReminders: z.boolean().optional(),
        spendingAlerts: z.boolean().optional(),
        monthlySummary: z.boolean().optional(),
        aiTipsEnabled: z.boolean().optional(),
      }),
      execute: async (input) => {
        const updated = await updateUserPreferences(userId, input);
        return {
          mutated: true,
          summary: input.currency
            ? `Updated currency to ${updated.currency}`
            : "Updated app settings",
          settings: {
            currency: updated.currency,
            notificationsEnabled: updated.notificationsEnabled,
            budgetReminders: updated.budgetReminders,
            goalReminders: updated.goalReminders,
            spendingAlerts: updated.spendingAlerts,
            monthlySummary: updated.monthlySummary,
            aiTipsEnabled: updated.aiTipsEnabled,
          },
        };
      },
    }),

    updateDisplayName: tool({
      description: "Update the user's display name on their profile.",
      inputSchema: z.object({
        name: z.string().trim().min(1).max(100),
      }),
      execute: async ({ name }) => {
        const updated = await updateUserName(userId, { name });
        return {
          mutated: true,
          summary: `Updated display name to "${updated?.name ?? name}"`,
          name: updated?.name ?? name,
        };
      },
    }),
  };
}

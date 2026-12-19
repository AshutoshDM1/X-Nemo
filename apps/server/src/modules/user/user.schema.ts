import { z } from "zod";

export const updateUserProfileSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty").max(100),
});

export const updateUserPreferencesSchema = z.object({
  notificationsEnabled: z.boolean().optional(),
  budgetReminders: z.boolean().optional(),
  goalReminders: z.boolean().optional(),
  spendingAlerts: z.boolean().optional(),
  monthlySummary: z.boolean().optional(),
  aiTipsEnabled: z.boolean().optional(),
  currency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]).optional(),
  expoPushToken: z.string().trim().max(255).nullable().optional(),
});

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type UpdateUserPreferencesInput = z.infer<typeof updateUserPreferencesSchema>;

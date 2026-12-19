import { apiJson } from "@/lib/api-client";

export type SupportedCurrency = "USD" | "INR" | "EUR" | "GBP" | "CAD" | "AUD";

export type UserPreferences = {
  id: string;
  userId: string;
  notificationsEnabled: boolean;
  budgetReminders: boolean;
  goalReminders: boolean;
  spendingAlerts: boolean;
  monthlySummary: boolean;
  aiTipsEnabled: boolean;
  currency: SupportedCurrency;
  expoPushToken: string | null;
};

export async function getUserPreferences(): Promise<UserPreferences> {
  const data = await apiJson<{ preferences: UserPreferences }>("/api/v1/user/preferences");
  return data.preferences;
}

export async function updateUserPreferences(
  patch: Partial<
    Pick<
      UserPreferences,
      | "notificationsEnabled"
      | "budgetReminders"
      | "goalReminders"
      | "spendingAlerts"
      | "monthlySummary"
      | "aiTipsEnabled"
      | "currency"
      | "expoPushToken"
    >
  >,
): Promise<UserPreferences> {
  const data = await apiJson<{ preferences: UserPreferences }>("/api/v1/user/preferences", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return data.preferences;
}

export async function updateCurrentUserName(name: string): Promise<void> {
  await apiJson("/api/v1/user/me", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export async function clearAllConversations(): Promise<{ cleared: boolean; deletedCount: number }> {
  return apiJson<{ cleared: boolean; deletedCount: number }>("/api/v1/conversations", {
    method: "DELETE",
  });
}

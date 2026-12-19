import { db, eq, financialProfiles, user, userPreferences } from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import type { UpdateUserPreferencesInput, UpdateUserProfileInput } from "./user.schema.js";

export async function listUsers() {
  return db.select().from(user);
}

export async function updateUserName(userId: string, input: UpdateUserProfileInput) {
  const [updated] = await db
    .update(user)
    .set({ name: input.name, updatedAt: new Date() })
    .where(eq(user.id, userId))
    .returning();

  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "User not found");
  }
  return updated;
}

export async function getOrCreateUserPreferences(userId: string) {
  const [existing] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId));

  if (existing) {
    return existing;
  }

  const [created] = await db.insert(userPreferences).values({ userId }).returning();
  return created;
}

export async function updateUserPreferences(userId: string, input: UpdateUserPreferencesInput) {
  await getOrCreateUserPreferences(userId);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(userPreferences)
      .set({
        ...(input.notificationsEnabled !== undefined
          ? { notificationsEnabled: input.notificationsEnabled }
          : {}),
        ...(input.budgetReminders !== undefined ? { budgetReminders: input.budgetReminders } : {}),
        ...(input.goalReminders !== undefined ? { goalReminders: input.goalReminders } : {}),
        ...(input.spendingAlerts !== undefined ? { spendingAlerts: input.spendingAlerts } : {}),
        ...(input.monthlySummary !== undefined ? { monthlySummary: input.monthlySummary } : {}),
        ...(input.aiTipsEnabled !== undefined ? { aiTipsEnabled: input.aiTipsEnabled } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.expoPushToken !== undefined ? { expoPushToken: input.expoPushToken } : {}),
        updatedAt: new Date(),
      })
      .where(eq(userPreferences.userId, userId))
      .returning();

    if (input.currency !== undefined) {
      await tx
        .update(financialProfiles)
        .set({ currency: input.currency, updatedAt: new Date() })
        .where(eq(financialProfiles.userId, userId));
    }

    return updated;
  });
}

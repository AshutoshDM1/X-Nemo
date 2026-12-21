import {
  and,
  db,
  desc,
  eq,
  type Notification,
  type NotificationTone,
  type NotificationType,
  notifications,
  sql,
} from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";
import { getOrCreateUserPreferences } from "../user/user.service.js";
import { sendExpoPushNotification } from "./push.service.js";

export type CreateNotificationInput = {
  type: NotificationType;
  title: string;
  body: string;
  tone?: NotificationTone;
  route?: string | null;
  dedupeKey?: string | null;
};

function getCurrencySymbol(currency: string): string {
  if (currency === "INR") return "₹";
  if (currency === "EUR") return "€";
  if (currency === "GBP") return "£";
  return "$";
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function getUnreadCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return row?.count ?? 0;
}

export async function listNotifications(
  userId: string,
  unreadOnly = false,
): Promise<{ notifications: Notification[]; unreadCount: number }> {
  const conditions = [eq(notifications.userId, userId)];
  if (unreadOnly) {
    conditions.push(eq(notifications.isRead, false));
  }

  const [items, unreadCount] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(100),
    getUnreadCount(userId),
  ]);

  return { notifications: items, unreadCount };
}

export async function markNotificationAsRead(
  userId: string,
  id: string,
): Promise<{ notification: Notification; unreadCount: number }> {
  const [existing] = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Notification not found");
  }

  const [updated] = existing.isRead
    ? [existing]
    : await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .returning();

  const unreadCount = await getUnreadCount(userId);
  return { notification: updated, unreadCount };
}

export async function markAllNotificationsAsRead(userId: string): Promise<{ unreadCount: number }> {
  await db
    .update(notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

  return { unreadCount: 0 };
}

export async function deleteNotification(
  userId: string,
  id: string,
): Promise<{ unreadCount: number }> {
  const [deleted] = await db
    .delete(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning();

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Notification not found");
  }

  const unreadCount = await getUnreadCount(userId);
  return { unreadCount };
}

export async function createNotificationIfNeeded(
  userId: string,
  input: CreateNotificationInput,
): Promise<Notification | null> {
  const prefs = await getOrCreateUserPreferences(userId);
  if (!prefs.notificationsEnabled) {
    return null;
  }

  if (
    (input.type === "budget_alert" ||
      input.type === "cashflow_warning" ||
      input.type === "large_expense") &&
    !prefs.spendingAlerts
  ) {
    return null;
  }

  if (input.type === "goal_milestone" && !prefs.goalReminders) {
    return null;
  }

  if (input.dedupeKey) {
    const [existing] = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.dedupeKey, input.dedupeKey)))
      .limit(1);

    if (existing) {
      return null;
    }
  }

  const [created] = await db
    .insert(notifications)
    .values({
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      tone: input.tone ?? "info",
      route: input.route ?? null,
      dedupeKey: input.dedupeKey ?? null,
    })
    .returning();

  if (prefs.expoPushToken) {
    void sendExpoPushNotification({
      userId,
      token: prefs.expoPushToken,
      title: created.title,
      body: created.body,
      data: {
        notificationId: created.id,
        type: created.type,
        route: created.route ?? "/notifications",
      },
    });
  }

  return created;
}

export async function notifyBudgetAndCashflowEvents(
  userId: string,
  params: {
    currency: string;
    totalMonthlyIncome: number;
    availableBalance: number;
    budgetStatus: {
      category: string;
      monthlyLimit: number;
      spent: number;
      percent: number;
      isOverBudget: boolean;
    }[];
    transaction?: {
      id: string;
      type: "income" | "expense";
      amount: number;
      category: string;
      description: string;
    };
  },
): Promise<Notification[]> {
  const createdList: Notification[] = [];
  const monthKey = getCurrentMonthKey();
  const sym = getCurrencySymbol(params.currency);

  for (const budget of params.budgetStatus) {
    const label = budget.category === "overall" ? "monthly" : budget.category;
    if (budget.isOverBudget) {
      const n = await createNotificationIfNeeded(userId, {
        type: "budget_alert",
        title: `Over ${label} budget!`,
        body: `You've spent ${sym}${budget.spent.toFixed(0)} against your ${sym}${budget.monthlyLimit.toFixed(0)} ${label} limit.`,
        tone: "warning",
        route: "/(tabs)/transactions",
        dedupeKey: `budget-over:${budget.category}:${monthKey}`,
      });
      if (n) createdList.push(n);
    } else if (budget.percent >= 80) {
      const n = await createNotificationIfNeeded(userId, {
        type: "budget_alert",
        title: `Approaching ${label} budget`,
        body: `You've used ${budget.percent}% of your ${label} budget this month.`,
        tone: "warning",
        route: "/(tabs)/transactions",
        dedupeKey: `budget-near:${budget.category}:${monthKey}`,
      });
      if (n) createdList.push(n);
    }
  }

  if (params.totalMonthlyIncome > 0 && params.availableBalance < 0) {
    const n = await createNotificationIfNeeded(userId, {
      type: "cashflow_warning",
      title: "Spending exceeds income",
      body: `Monthly expenses are ${sym}${Math.abs(params.availableBalance).toFixed(0)} higher than your recorded income.`,
      tone: "warning",
      route: "/(tabs)/dashboard",
      dedupeKey: `cashflow-deficit:${monthKey}`,
    });
    if (n) createdList.push(n);
  }

  if (
    params.transaction &&
    params.transaction.type === "expense" &&
    params.totalMonthlyIncome > 0 &&
    params.transaction.amount >= params.totalMonthlyIncome * 0.25
  ) {
    const pct = Math.round((params.transaction.amount / params.totalMonthlyIncome) * 100);
    const n = await createNotificationIfNeeded(userId, {
      type: "large_expense",
      title: `Large expense: ${params.transaction.description}`,
      body: `${sym}${params.transaction.amount.toFixed(0)} (${pct}% of monthly income) logged in ${params.transaction.category}.`,
      tone: "info",
      route: "/(tabs)/transactions",
      dedupeKey: `large-expense:${params.transaction.id}`,
    });
    if (n) createdList.push(n);
  }

  return createdList;
}

export async function notifyGoalMilestone(
  userId: string,
  goal: {
    id: string;
    title: string;
    currentAmount: number;
    targetAmount: number;
  },
): Promise<Notification[]> {
  if (goal.targetAmount <= 0) return [];
  const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);
  const createdList: Notification[] = [];

  if (pct >= 100) {
    const n = await createNotificationIfNeeded(userId, {
      type: "goal_milestone",
      title: `Goal reached: ${goal.title}!`,
      body: "Congratulations! You've hit 100% of your savings target.",
      tone: "positive",
      route: "/(tabs)/transactions",
      dedupeKey: `goal-100:${goal.id}`,
    });
    if (n) createdList.push(n);
  } else if (pct >= 50) {
    const n = await createNotificationIfNeeded(userId, {
      type: "goal_milestone",
      title: `Halfway to ${goal.title}`,
      body: `You're ${pct}% of the way toward your ${goal.title} savings goal.`,
      tone: "positive",
      route: "/(tabs)/transactions",
      dedupeKey: `goal-50:${goal.id}`,
    });
    if (n) createdList.push(n);
  }

  return createdList;
}

export async function notifyStatementImported(
  userId: string,
  importedCount: number,
): Promise<Notification | null> {
  if (importedCount <= 0) return null;
  return createNotificationIfNeeded(userId, {
    type: "statement_imported",
    title: "Bank statement imported",
    body: `${importedCount} transaction${importedCount === 1 ? "" : "s"} added to your activity.`,
    tone: "positive",
    route: "/(tabs)/transactions",
  });
}

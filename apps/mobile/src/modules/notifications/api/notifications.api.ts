import { apiJson } from "@/lib/api-client";

export type NotificationType =
  | "budget_alert"
  | "cashflow_warning"
  | "large_expense"
  | "goal_milestone"
  | "statement_imported"
  | "system";

export type NotificationTone = "warning" | "positive" | "info";

export type AppNotification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  tone: NotificationTone;
  route: string | null;
  dedupeKey: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
};

export async function listNotifications(unreadOnly = false): Promise<{
  notifications: AppNotification[];
  unreadCount: number;
}> {
  const qs = unreadOnly ? "?unreadOnly=true" : "";
  return apiJson<{ notifications: AppNotification[]; unreadCount: number }>(
    `/api/v1/notifications${qs}`,
  );
}

export async function markNotificationRead(id: string): Promise<{
  notification: AppNotification;
  unreadCount: number;
}> {
  return apiJson<{ notification: AppNotification; unreadCount: number }>(
    `/api/v1/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" },
  );
}

export async function markAllNotificationsRead(): Promise<{ unreadCount: number }> {
  return apiJson<{ unreadCount: number }>("/api/v1/notifications/read-all", {
    method: "PATCH",
  });
}

export async function deleteNotification(id: string): Promise<{ unreadCount: number }> {
  return apiJson<{ unreadCount: number }>(`/api/v1/notifications/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

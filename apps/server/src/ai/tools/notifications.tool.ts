import { tool } from "ai";
import { z } from "zod";
import {
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../../modules/notifications/notifications.service.js";

/**
 * Creates user-scoped tools for reading and managing app notifications and alerts.
 */
export function createNotificationTools(userId: string) {
  return {
    getNotifications: tool({
      description:
        "Fetch the user's recent financial notifications and alerts (budget warnings, cashflow alerts, goal milestones, statement imports).",
      inputSchema: z.object({
        unreadOnly: z
          .boolean()
          .optional()
          .default(false)
          .describe("Set true to return only unread notifications."),
      }),
      execute: async ({ unreadOnly }) => {
        const result = await listNotifications(userId, unreadOnly);
        return {
          unreadCount: result.unreadCount,
          notifications: result.notifications.slice(0, 15).map((n) => ({
            id: n.id,
            type: n.type,
            title: n.title,
            body: n.body,
            tone: n.tone,
            isRead: n.isRead,
            createdAt: n.createdAt.toISOString(),
          })),
        };
      },
    }),

    markNotificationsRead: tool({
      description:
        "Mark a specific notification as read by notificationId, or mark all unread notifications as read.",
      inputSchema: z.object({
        notificationId: z
          .string()
          .uuid()
          .optional()
          .describe("UUID of a single notification to mark as read."),
        all: z
          .boolean()
          .optional()
          .default(false)
          .describe("Set true to mark all notifications as read."),
      }),
      execute: async ({ notificationId, all }) => {
        if (all) {
          await markAllNotificationsAsRead(userId);
          return {
            mutated: true,
            summary: "Marked all notifications as read",
          };
        }
        if (!notificationId) {
          return {
            mutated: false,
            summary: "Provide either notificationId or all=true",
          };
        }
        await markNotificationAsRead(userId, notificationId);
        return {
          mutated: true,
          summary: "Marked notification as read",
        };
      },
    }),
  };
}

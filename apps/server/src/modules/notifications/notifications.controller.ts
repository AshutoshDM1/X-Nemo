import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { listNotificationsQuerySchema } from "./notifications.schema.js";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notifications.service.js";

export async function listNotificationsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const query = listNotificationsQuerySchema.parse(req.query);
  const result = await listNotifications(user.id, query.unreadOnly);
  res.json(result);
}

export async function markNotificationReadHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const id = String(req.params.id);
  const result = await markNotificationAsRead(user.id, id);
  res.json(result);
}

export async function markAllNotificationsReadHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const result = await markAllNotificationsAsRead(user.id);
  res.json(result);
}

export async function deleteNotificationHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const id = String(req.params.id);
  const result = await deleteNotification(user.id, id);
  res.json(result);
}

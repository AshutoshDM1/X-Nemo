import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import { type CreateConversationInput, conversationIdParamSchema } from "./conversations.schema.js";
import {
  clearUserConversations,
  createUserConversation,
  deleteUserConversation,
  getUserConversationWithMessages,
  listUserConversations,
} from "./conversations.service.js";

export async function listConversationsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const items = await listUserConversations(user.id);
  res.json({ conversations: items });
}

export async function createConversationHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CreateConversationInput>(req);
  const conversation = await createUserConversation(user.id, input.title);
  res.status(201).json({ conversation });
}

export async function getConversationHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = conversationIdParamSchema.parse(req.params);
  const data = await getUserConversationWithMessages(user.id, id);
  res.json(data);
}

export async function deleteConversationHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = conversationIdParamSchema.parse(req.params);
  const deleted = await deleteUserConversation(user.id, id);
  res.json({ deleted: true, id: deleted.id });
}

export async function clearConversationsHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const deletedCount = await clearUserConversations(user.id);
  res.json({ cleared: true, deletedCount });
}

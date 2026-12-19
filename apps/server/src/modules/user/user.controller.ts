import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import type { UpdateUserPreferencesInput, UpdateUserProfileInput } from "./user.schema.js";
import {
  getOrCreateUserPreferences,
  listUsers,
  updateUserName,
  updateUserPreferences,
} from "./user.service.js";

export async function getUsers(_req: Request, res: Response): Promise<void> {
  const allUsers = await listUsers();
  res.json({ users: allUsers });
}

export function getCurrentUser(req: Request, res: Response): void {
  const { user, session } = getAuthSession(req);
  res.json({ user, session });
}

export async function updateCurrentUserHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateUserProfileInput>(req);
  const updated = await updateUserName(user.id, input);
  res.json({ user: updated });
}

export async function getPreferencesHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const preferences = await getOrCreateUserPreferences(user.id);
  res.json({ preferences });
}

export async function updatePreferencesHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateUserPreferencesInput>(req);
  const preferences = await updateUserPreferences(user.id, input);
  res.json({ preferences });
}

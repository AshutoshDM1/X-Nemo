import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { listUsers } from "./user.service.js";

export async function getUsers(_req: Request, res: Response): Promise<void> {
  const allUsers = await listUsers();
  res.json({ users: allUsers });
}

export function getCurrentUser(req: Request, res: Response): void {
  const { user, session } = getAuthSession(req);
  res.json({ user, session });
}

import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import {
  type CreateMemoryInput,
  memoryIdParamSchema,
  type UpdateMemoryInput,
} from "./memory.schema.js";
import {
  clearUserMemories,
  createUserMemory,
  deleteUserMemory,
  listUserMemories,
  updateUserMemory,
} from "./memory.service.js";

export async function listMemoriesHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const memories = await listUserMemories(user.id);
  res.json({ memories });
}

export async function createMemoryHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CreateMemoryInput>(req);
  const { memory, deduplicated } = await createUserMemory(user.id, input);
  res.status(deduplicated ? 200 : 201).json({ memory, deduplicated });
}

export async function updateMemoryHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = memoryIdParamSchema.parse(req.params);
  const input = getValidatedBody<UpdateMemoryInput>(req);
  const memory = await updateUserMemory(user.id, id, input);
  res.json({ memory });
}

export async function deleteMemoryHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const { id } = memoryIdParamSchema.parse(req.params);
  const deleted = await deleteUserMemory(user.id, id);
  res.json({ deleted: true, id: deleted.id });
}

export async function clearMemoriesHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const deletedCount = await clearUserMemories(user.id);
  res.json({ cleared: true, deletedCount });
}

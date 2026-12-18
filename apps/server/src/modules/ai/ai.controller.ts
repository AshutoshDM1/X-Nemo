import type { Request, Response } from "express";
import { getValidatedBody } from "../../middleware/validate.js";
import type { AiTextRequestInput } from "./ai.schema.js";
import { generateAiText, getAiStatus, streamAiChat } from "./ai.service.js";

export function getAiHealth(_req: Request, res: Response): void {
  res.json(getAiStatus());
}

export async function generateTextHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  const result = await generateAiText(input);
  res.json(result);
}

export async function streamChatHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  await streamAiChat(input, res);
}

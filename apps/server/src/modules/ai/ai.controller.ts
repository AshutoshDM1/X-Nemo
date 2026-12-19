import { fromNodeHeaders } from "better-auth/node";
import type { Request, Response } from "express";
import { auth } from "../../auth/index.js";
import { getValidatedBody } from "../../middleware/validate.js";
import type { AiTextRequestInput } from "./ai.schema.js";
import { generateAiText, getAiStatus, streamAiChat } from "./ai.service.js";

export function getAiHealth(_req: Request, res: Response): void {
  res.json(getAiStatus());
}

export async function generateTextHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  const result = await generateAiText(input, session?.user.id);
  res.json(result);
}

export async function streamChatHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  await streamAiChat(input, res, session?.user.id);
}

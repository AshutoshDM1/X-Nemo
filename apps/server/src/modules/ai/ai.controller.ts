import type { Request, Response } from "express";
import { AppError } from "../../middleware/error-handler.js";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import type { AiSpeakRequestInput, AiTextRequestInput } from "./ai.schema.js";
import {
  extractVoiceOnboarding,
  generateAiText,
  getAiStatus,
  streamAiChat,
  synthesizeSpeech,
  transcribeAudioBuffer,
} from "./ai.service.js";
import type { OnboardingVoiceRequestInput } from "./onboarding-voice.schema.js";

export function getAiHealth(_req: Request, res: Response): void {
  res.json(getAiStatus());
}

export async function generateTextHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  const { user } = getAuthSession(req);
  const result = await generateAiText(input, user.id);
  res.json(result);
}

export async function streamChatHandler(req: Request, res: Response): Promise<void> {
  const input = getValidatedBody<AiTextRequestInput>(req);
  const { user } = getAuthSession(req);
  await streamAiChat(input, res, user.id);
}

export async function transcribeAudioHandler(req: Request, res: Response): Promise<void> {
  getAuthSession(req);
  if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
    throw new AppError(400, "BAD_REQUEST", "Audio file is required under field 'file'.");
  }
  const result = await transcribeAudioBuffer(req.file.buffer);
  res.json(result);
}

export async function onboardingVoiceHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<OnboardingVoiceRequestInput>(req);
  const result = await extractVoiceOnboarding(input, user.id);
  res.json(result);
}

export async function speakHandler(req: Request, res: Response): Promise<void> {
  getAuthSession(req);
  const input = getValidatedBody<AiSpeakRequestInput>(req);
  const result = await synthesizeSpeech(input);
  res.json(result);
}

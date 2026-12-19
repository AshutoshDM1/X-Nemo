import type { Request, Response } from "express";
import { getAuthSession } from "../../middleware/require-auth.js";
import { getValidatedBody } from "../../middleware/validate.js";
import type {
  CompleteOnboardingInput,
  UpdateOnboardingInput,
  UpdateProfileInput,
} from "./finance.schema.js";
import {
  completeOnboarding,
  getOrCreateFinancialProfile,
  saveOnboardingProgress,
  updateFinancialProfile,
} from "./finance.service.js";

export async function getProfileHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const profile = await getOrCreateFinancialProfile(user.id);
  res.json({ profile });
}

export async function updateProfileHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateProfileInput>(req);
  const profile = await updateFinancialProfile(user.id, input);
  res.json({ profile });
}

export async function saveOnboardingHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<UpdateOnboardingInput>(req);
  const profile = await saveOnboardingProgress(user.id, input);
  res.json({ profile });
}

export async function completeOnboardingHandler(req: Request, res: Response): Promise<void> {
  const { user } = getAuthSession(req);
  const input = getValidatedBody<CompleteOnboardingInput>(req);
  const profile = await completeOnboarding(user.id, input);
  res.json({ profile });
}

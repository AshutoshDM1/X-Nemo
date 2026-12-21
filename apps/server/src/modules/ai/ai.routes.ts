import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import {
  generateTextHandler,
  getAiHealth,
  onboardingVoiceHandler,
  speakHandler,
  streamChatHandler,
  transcribeAudioHandler,
} from "./ai.controller.js";
import { aiSpeakRequestSchema, aiTextRequestSchema } from "./ai.schema.js";
import { onboardingVoiceRequestSchema } from "./onboarding-voice.schema.js";

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
});

export const aiRouter = Router();

aiRouter.get("/health", getAiHealth);
aiRouter.post("/generate", requireAuth, validateBody(aiTextRequestSchema), generateTextHandler);
aiRouter.post("/chat", requireAuth, validateBody(aiTextRequestSchema), streamChatHandler);
aiRouter.post("/transcribe", requireAuth, audioUpload.single("file"), transcribeAudioHandler);
aiRouter.post(
  "/onboarding-voice",
  requireAuth,
  validateBody(onboardingVoiceRequestSchema),
  onboardingVoiceHandler,
);
aiRouter.post("/speak", requireAuth, validateBody(aiSpeakRequestSchema), speakHandler);

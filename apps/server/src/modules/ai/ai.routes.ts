import { Router } from "express";
import { validateBody } from "../../middleware/validate.js";
import { generateTextHandler, getAiHealth, streamChatHandler } from "./ai.controller.js";
import { aiTextRequestSchema } from "./ai.schema.js";

export const aiRouter = Router();

aiRouter.get("/health", getAiHealth);
aiRouter.post("/generate", validateBody(aiTextRequestSchema), generateTextHandler);
aiRouter.post("/chat", validateBody(aiTextRequestSchema), streamChatHandler);

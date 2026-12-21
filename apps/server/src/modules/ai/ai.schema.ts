import { z } from "zod";
import { DEFAULT_AI_MODEL_ID } from "../../ai/index.js";

/**
 * Request body schema shared by AI text generation and streaming chat endpoints.
 * Enforces the single default model (openai/gpt-4.1-mini) and requires either
 * `prompt` or `messages`, but not both.
 */
export const aiTextRequestSchema = z
  .object({
    prompt: z.string().trim().min(1, "Prompt must not be empty").optional(),
    messages: z.array(z.unknown()).min(1, "Messages must not be empty").optional(),
    conversationId: z.string().uuid("Invalid conversation ID").optional(),
    mode: z.enum(["chat", "voice"]).optional(),
    instructions: z.string().trim().min(1).optional(),
    maxOutputTokens: z.number().int().positive().max(16384).optional(),
    temperature: z.number().min(0).max(2).optional(),
    model: z
      .literal(DEFAULT_AI_MODEL_ID, {
        error: `Only the default model (${DEFAULT_AI_MODEL_ID}) is supported`,
      })
      .optional(),
  })
  .refine((data) => Boolean(data.prompt) !== Boolean(data.messages), {
    message: "Provide either 'prompt' or 'messages', but not both.",
  });

export type AiTextRequestInput = z.infer<typeof aiTextRequestSchema>;

export const aiSpeakRequestSchema = z.object({
  text: z.string().trim().min(1, "Text must not be empty").max(2000),
  voice: z
    .enum(["alloy", "ash", "ballad", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer"])
    .optional(),
});

export type AiSpeakRequestInput = z.infer<typeof aiSpeakRequestSchema>;

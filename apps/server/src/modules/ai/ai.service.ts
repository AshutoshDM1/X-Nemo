import {
  convertToModelMessages,
  generateText,
  type ModelMessage,
  modelMessageSchema,
  pipeUIMessageStreamToResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";
import type { Response } from "express";
import { z } from "zod";
import {
  AI_PROVIDER_NAME,
  DEFAULT_AI_MODEL_ID,
  getDefaultModel,
  isAiGatewayConfigured,
} from "../../ai/index.js";
import { AppError } from "../../middleware/error-handler.js";
import type { AiTextRequestInput } from "./ai.schema.js";

const modelMessagesArraySchema = z.array(modelMessageSchema).min(1);

type PromptTarget = { prompt: string } | { messages: ModelMessage[] };

function isUiMessageLike(item: unknown): boolean {
  return (
    typeof item === "object" &&
    item !== null &&
    "parts" in item &&
    Array.isArray((item as { parts?: unknown }).parts)
  );
}

async function resolvePromptTarget(input: AiTextRequestInput): Promise<PromptTarget> {
  if (input.prompt) {
    return { prompt: input.prompt };
  }

  const rawMessages = input.messages ?? [];
  if (rawMessages.some(isUiMessageLike)) {
    const validated = await safeValidateUIMessages({ messages: rawMessages });
    if (!validated.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid UI messages payload", {
        cause: validated.error.message,
      });
    }
    return { messages: await convertToModelMessages(validated.data) };
  }

  const parsed = modelMessagesArraySchema.safeParse(rawMessages);
  if (!parsed.success) {
    throw parsed.error;
  }

  return { messages: parsed.data };
}

async function buildGenerationOptions(input: AiTextRequestInput) {
  const model = getDefaultModel();
  const promptTarget = await resolvePromptTarget(input);

  return {
    model,
    ...promptTarget,
    ...(input.instructions !== undefined ? { instructions: input.instructions } : {}),
    ...(input.maxOutputTokens !== undefined ? { maxOutputTokens: input.maxOutputTokens } : {}),
    ...(input.temperature !== undefined ? { temperature: input.temperature } : {}),
  };
}

export function getAiStatus() {
  return {
    status: "ok",
    configured: isAiGatewayConfigured(),
    provider: AI_PROVIDER_NAME,
    model: DEFAULT_AI_MODEL_ID,
  };
}

export async function generateAiText(input: AiTextRequestInput) {
  const options = await buildGenerationOptions(input);
  const result = await generateText(options);

  return {
    text: result.text,
    model: DEFAULT_AI_MODEL_ID,
    finishReason: result.finishReason,
    usage: result.usage,
  };
}

export async function streamAiChat(input: AiTextRequestInput, response: Response): Promise<void> {
  const options = await buildGenerationOptions(input);
  const result = streamText({
    ...options,
    onError: ({ error }) => {
      console.error("AI stream error:", error);
    },
  });

  await pipeUIMessageStreamToResponse({
    response,
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error) =>
        error instanceof Error
          ? error.message
          : "An error occurred while streaming the AI response",
    }),
  });
}

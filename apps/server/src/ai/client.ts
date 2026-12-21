import { createGateway, generateText } from "ai";
import {
  AI_MODEL_FALLBACK_CHAIN,
  DEFAULT_AI_MODEL_ID,
  DEFAULT_SPEECH_MODEL_ID,
  DEFAULT_TRANSCRIPTION_MODEL_ID,
  getAiGatewayApiKey,
} from "./config.js";

/**
 * Vercel AI Gateway provider bound to AI_GATEWAY_API_KEY with no fallback defaults.
 */
export const aiGateway = createGateway({
  apiKey: () => getAiGatewayApiKey(),
});

/**
 * Returns the primary language model instance (openai/gpt-4.1-mini).
 */
export function getDefaultModel() {
  getAiGatewayApiKey();
  return aiGateway(DEFAULT_AI_MODEL_ID);
}

/**
 * Returns a specific language model instance from the fallback chain.
 */
export function getModelById(modelId: string = DEFAULT_AI_MODEL_ID) {
  getAiGatewayApiKey();
  return aiGateway(modelId);
}

/**
 * Returns all fallback model IDs after the primary model.
 */
export function getFallbackModelIds(): string[] {
  return AI_MODEL_FALLBACK_CHAIN.slice(1);
}

/**
 * Checks whether an AI provider error should trigger fallback to the next model.
 */
export function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /rate limit|429|GatewayRateLimitError|quota|overloaded|503|unavailable/i.test(msg);
}

type GenerateTextParams = Parameters<typeof generateText>[0];

/**
 * Runs `generateText` across `AI_MODEL_FALLBACK_CHAIN` (GPT-first) when retryable
 * provider errors such as 429 rate limits occur.
 */
export async function generateTextWithFallback<T extends Omit<GenerateTextParams, "model">>(
  options: T,
  label = "AI",
): Promise<{
  result: Awaited<ReturnType<typeof generateText>>;
  modelId: string;
}> {
  let lastError: unknown;

  for (const modelId of AI_MODEL_FALLBACK_CHAIN) {
    try {
      const result = await generateText({
        ...(options as unknown as GenerateTextParams),
        model: getModelById(modelId),
      });
      return { result, modelId };
    } catch (err) {
      lastError = err;
      if (!isRetryableModelError(err)) throw err;
      console.warn(`[${label}] Model ${modelId} hit retryable error, trying next fallback...`);
    }
  }

  throw lastError;
}

/**
 * Returns the Whisper transcription model instance (openai/whisper-1) via AI Gateway.
 */
export function getTranscriptionModel() {
  getAiGatewayApiKey();
  return aiGateway.transcription(DEFAULT_TRANSCRIPTION_MODEL_ID);
}

/**
 * Returns the neural TTS speech model instance (openai/gpt-4o-mini-tts) via AI Gateway.
 */
export function getSpeechModel() {
  getAiGatewayApiKey();
  return aiGateway.speech(DEFAULT_SPEECH_MODEL_ID);
}

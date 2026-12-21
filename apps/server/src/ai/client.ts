import { createGateway } from "ai";
import {
  AI_MODEL_FALLBACK_CHAIN,
  DEFAULT_AI_MODEL_ID,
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
 * Returns the Whisper transcription model instance (openai/whisper-1) via AI Gateway.
 */
export function getTranscriptionModel() {
  getAiGatewayApiKey();
  return aiGateway.transcription(DEFAULT_TRANSCRIPTION_MODEL_ID);
}

import { createGateway } from "ai";
import {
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
 * Returns the single configured language model instance (openai/gpt-4.1-mini).
 */
export function getDefaultModel() {
  getAiGatewayApiKey();
  return aiGateway(DEFAULT_AI_MODEL_ID);
}

/**
 * Returns the Whisper transcription model instance (openai/whisper-1) via AI Gateway.
 */
export function getTranscriptionModel() {
  getAiGatewayApiKey();
  return aiGateway.transcription(DEFAULT_TRANSCRIPTION_MODEL_ID);
}

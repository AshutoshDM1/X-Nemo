import { requireEnv } from "../config/env.js";

/**
 * Default language model and GPT-first fallback chain via Vercel AI Gateway.
 */
export const DEFAULT_AI_MODEL_ID = "openai/gpt-4.1-mini" as const;

export const AI_MODEL_FALLBACK_CHAIN = [
  "openai/gpt-4.1-mini",
  "openai/gpt-4o-mini",
  "openai/gpt-4.1-nano",
  "google/gemini-2.5-flash",
] as const;

export const DEFAULT_TRANSCRIPTION_MODEL_ID = "openai/whisper-1" as const;

export const DEFAULT_SPEECH_MODEL_ID = "elevenlabs/eleven-flash-v2.5" as const;

export const DEFAULT_SPEECH_VOICE = "EXAVITQu4vr4xnSDxMaL" as const;

export const AI_PROVIDER_NAME = "vercel-ai-gateway" as const;

/**
 * Returns the Vercel AI Gateway API key, throwing explicitly if not configured.
 */
export function getAiGatewayApiKey(): string {
  return requireEnv("AI_GATEWAY_API_KEY");
}

/**
 * Reports whether an AI Gateway API key is currently present in the environment.
 */
export function isAiGatewayConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY?.trim());
}

/**
 * Returns the Tavily API key, throwing explicitly if not configured.
 */
export function getTavilyApiKey(): string {
  return requireEnv("TAVILY_API_KEY");
}

/**
 * Reports whether a Tavily API key is currently present in the environment.
 */
export function isTavilyConfigured(): boolean {
  return Boolean(process.env.TAVILY_API_KEY?.trim());
}

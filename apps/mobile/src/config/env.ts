/**
 * Returns the configured backend API URL without fallback defaults.
 * Metro statically inlines `process.env.EXPO_PUBLIC_*` at build/bundle time.
 */
export function getApiBaseUrl(): string {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!apiUrl) {
    throw new Error("Missing required environment variable: EXPO_PUBLIC_API_URL");
  }
  return apiUrl.replace(/\/+$/, "");
}

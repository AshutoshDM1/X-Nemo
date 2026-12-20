import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";
import { authClient } from "@/lib/auth-client";

export async function buildApiHeaders(
  extra: Record<string, string> = {},
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...extra };

  const expoAuth = authClient as typeof authClient & {
    getCookie?: () => Promise<string>;
  };

  if (Platform.OS !== "web" && typeof expoAuth.getCookie === "function") {
    const cookie = await expoAuth.getCookie();
    if (cookie) {
      headers.cookie = cookie;
    }
  }

  return headers;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders(init.body ? { "Content-Type": "application/json" } : {});

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
    credentials: Platform.OS === "web" ? "include" : "omit",
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      if (!response.ok) {
        throw new Error(`Server error (${response.status}): ${text.slice(0, 120).trim()}`);
      }
      throw new Error(`Invalid JSON response from server (${response.status})`);
    }
  }

  if (!response.ok) {
    const errObj = data as { error?: { message?: string }; message?: string } | null;
    throw new Error(
      errObj?.error?.message ?? errObj?.message ?? `Request failed (${response.status})`,
    );
  }

  return data as T;
}

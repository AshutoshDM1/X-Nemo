import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";
import { authClient } from "@/lib/auth-client";

export type ConversationItem = {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type StoredChatMessage = {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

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

async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders(init.body ? { "Content-Type": "application/json" } : {});

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
    credentials: Platform.OS === "web" ? "include" : "omit",
  });

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const errObj = data as { error?: { message?: string }; message?: string } | null;
    throw new Error(
      errObj?.error?.message ?? errObj?.message ?? `Request failed (${response.status})`,
    );
  }

  return data as T;
}

export async function listConversations(): Promise<ConversationItem[]> {
  const data = await apiJson<{ conversations: ConversationItem[] }>("/api/v1/conversations");
  return data.conversations;
}

export async function createConversation(title?: string): Promise<ConversationItem> {
  const data = await apiJson<{ conversation: ConversationItem }>("/api/v1/conversations", {
    method: "POST",
    body: JSON.stringify(title ? { title } : {}),
  });
  return data.conversation;
}

export async function getConversation(
  conversationId: string,
): Promise<{ conversation: ConversationItem; messages: StoredChatMessage[] }> {
  return apiJson<{ conversation: ConversationItem; messages: StoredChatMessage[] }>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}`,
  );
}

export async function deleteConversation(conversationId: string): Promise<void> {
  await apiJson<{ deleted: boolean; id: string }>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" },
  );
}

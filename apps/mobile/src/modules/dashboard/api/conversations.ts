import { apiJson, buildApiHeaders } from "@/lib/api-client";

export { buildApiHeaders };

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

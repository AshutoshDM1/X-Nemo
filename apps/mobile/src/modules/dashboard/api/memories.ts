import { apiJson } from "@/lib/api-client";

export type MemoryCategory = "preference" | "goal" | "fact" | "financial_habit" | "constraint";

export type UserMemoryItem = {
  id: string;
  userId: string;
  content: string;
  category: MemoryCategory;
  importance: number;
  sourceConversationId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listMemories(): Promise<UserMemoryItem[]> {
  const data = await apiJson<{ memories: UserMemoryItem[] }>("/api/v1/memories");
  return data.memories;
}

export async function createMemory(input: {
  content: string;
  category?: MemoryCategory;
  importance?: number;
}): Promise<UserMemoryItem> {
  const data = await apiJson<{ memory: UserMemoryItem }>("/api/v1/memories", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.memory;
}

export async function updateMemory(
  id: string,
  input: {
    content?: string;
    category?: MemoryCategory;
    importance?: number;
  },
): Promise<UserMemoryItem> {
  const data = await apiJson<{ memory: UserMemoryItem }>(`/api/v1/memories/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return data.memory;
}

export async function deleteMemory(id: string): Promise<void> {
  await apiJson<{ deleted: boolean }>(`/api/v1/memories/${id}`, { method: "DELETE" });
}

export async function clearMemories(): Promise<number> {
  const data = await apiJson<{ cleared: boolean; deletedCount: number }>("/api/v1/memories", {
    method: "DELETE",
  });
  return data.deletedCount;
}

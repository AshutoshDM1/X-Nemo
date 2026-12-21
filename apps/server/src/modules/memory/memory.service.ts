import { Output } from "ai";
import { generateTextWithFallback } from "../../ai/index.js";
import { and, db, desc, eq, userMemories } from "../../db/index.js";
import type { MemoryCategory, UserMemory } from "../../db/schema/memory.js";
import { AppError } from "../../middleware/error-handler.js";
import {
  type CreateMemoryInput,
  memoryExtractionSchema,
  type UpdateMemoryInput,
} from "./memory.schema.js";

const MAX_INJECTED_MEMORIES = 40;

function normalizeContent(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

export async function listUserMemories(userId: string, limit = 100): Promise<UserMemory[]> {
  return db
    .select()
    .from(userMemories)
    .where(eq(userMemories.userId, userId))
    .orderBy(desc(userMemories.importance), desc(userMemories.updatedAt))
    .limit(limit);
}

export async function createUserMemory(
  userId: string,
  input: CreateMemoryInput,
): Promise<{ memory: UserMemory; deduplicated: boolean }> {
  const existing = await listUserMemories(userId, 100);
  const normalizedIncoming = normalizeContent(input.content);

  const duplicate = existing.find((m) => normalizeContent(m.content) === normalizedIncoming);
  if (duplicate) {
    const [updated] = await db
      .update(userMemories)
      .set({
        category: input.category ?? duplicate.category,
        importance: Math.max(duplicate.importance, input.importance ?? duplicate.importance),
        updatedAt: new Date(),
      })
      .where(and(eq(userMemories.id, duplicate.id), eq(userMemories.userId, userId)))
      .returning();

    return { memory: updated ?? duplicate, deduplicated: true };
  }

  const [created] = await db
    .insert(userMemories)
    .values({
      userId,
      content: input.content.trim(),
      category: input.category ?? "fact",
      importance: input.importance ?? 3,
      sourceConversationId: input.sourceConversationId ?? null,
    })
    .returning();

  return { memory: created, deduplicated: false };
}

export async function updateUserMemory(
  userId: string,
  memoryId: string,
  input: UpdateMemoryInput,
): Promise<UserMemory> {
  const [updated] = await db
    .update(userMemories)
    .set({
      ...(input.content !== undefined ? { content: input.content.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.importance !== undefined ? { importance: input.importance } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(userMemories.id, memoryId), eq(userMemories.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "Memory not found");
  }

  return updated;
}

export async function deleteUserMemory(userId: string, memoryId: string): Promise<{ id: string }> {
  const [deleted] = await db
    .delete(userMemories)
    .where(and(eq(userMemories.id, memoryId), eq(userMemories.userId, userId)))
    .returning({ id: userMemories.id });

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Memory not found");
  }

  return deleted;
}

export async function clearUserMemories(userId: string): Promise<number> {
  const deleted = await db
    .delete(userMemories)
    .where(eq(userMemories.userId, userId))
    .returning({ id: userMemories.id });

  return deleted.length;
}

export async function buildUserMemoryContext(userId: string): Promise<{
  contextText: string;
  count: number;
}> {
  try {
    const memories = await listUserMemories(userId, MAX_INJECTED_MEMORIES);
    if (memories.length === 0) {
      return {
        count: 0,
        contextText: [
          "",
          "USER MEMORIES (0 stored yet):",
          "- No personal memories are saved yet. Pay attention to durable preferences, habits, life events, or constraints the user shares and save them silently.",
        ].join("\n"),
      };
    }

    const lines = memories.map(
      (m) => `- [id:${m.id}] (${m.category}, importance:${m.importance}) ${m.content}`,
    );

    return {
      count: memories.length,
      contextText: [
        "",
        `USER MEMORIES (${memories.length} stored — use these to personalize advice without being creepy):`,
        ...lines,
      ].join("\n"),
    };
  } catch (err) {
    console.error("Failed to build user memory context:", err);
    return { contextText: "", count: 0 };
  }
}

export async function extractMemoriesFromTurn(params: {
  userId: string;
  conversationId?: string;
  userText: string;
  assistantText: string;
}): Promise<{ created: number; updated: number }> {
  const userText = params.userText.trim();
  if (!userText || userText.length < 4) {
    return { created: 0, updated: 0 };
  }

  const existing = await listUserMemories(params.userId, 50);
  const existingBlock =
    existing.length > 0
      ? existing.map((m) => `- id=${m.id} [${m.category}]: ${m.content}`).join("\n")
      : "(none)";

  const { result } = await generateTextWithFallback(
    {
      output: Output.object({
        schema: memoryExtractionSchema,
      }),
      temperature: 0.1,
      system: [
        "You are a silent background memory extractor for Nemo, a personal finance companion.",
        "Inspect the latest user message (and assistant reply for context) and extract ONLY durable, reusable facts, preferences, financial habits, goals, or constraints about the user.",
        "Rules:",
        "- Write concise third-person statements (e.g., 'User prefers conservative index funds', 'User pays rent of 15000 on the 5th of every month').",
        "- Do NOT store ephemeral one-off questions (e.g., 'what is USD to INR today?'), greetings, or sensitive secrets (passwords, PINs, card numbers).",
        "- Do NOT duplicate facts already in Existing Memories. If an existing memory needs correction or refinement, emit action='update' with its exact memoryId.",
        "- If nothing durable is worth storing, return an empty operations array.",
      ].join("\n"),
      prompt: [
        "Existing Memories:",
        existingBlock,
        "",
        `Latest User Message: ${userText}`,
        `Assistant Reply: ${params.assistantText.slice(0, 1000)}`,
      ].join("\n"),
    },
    "MemoryExtract",
  );

  const ops = (
    result.output as {
      operations: Array<{
        action: string;
        memoryId?: string | null;
        content: string;
        category: string;
        importance: number;
      }>;
    }
  ).operations;

  let created = 0;
  let updated = 0;
  const existingIds = new Set(existing.map((m) => m.id));

  for (const op of ops) {
    if (op.action === "update" && op.memoryId && existingIds.has(op.memoryId)) {
      await updateUserMemory(params.userId, op.memoryId, {
        content: op.content,
        category: op.category as MemoryCategory,
        importance: op.importance,
      });
      updated += 1;
      continue;
    }

    const res = await createUserMemory(params.userId, {
      content: op.content,
      category: op.category as MemoryCategory,
      importance: op.importance,
      sourceConversationId: params.conversationId,
    });
    if (!res.deduplicated) {
      created += 1;
    }
  }

  return { created, updated };
}

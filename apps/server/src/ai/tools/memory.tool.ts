import { tool } from "ai";
import { z } from "zod";
import { MEMORY_CATEGORIES } from "../../modules/memory/memory.schema.js";
import {
  createUserMemory,
  deleteUserMemory,
  updateUserMemory,
} from "../../modules/memory/memory.service.js";

/**
 * Creates user-scoped silent memory tools so Nemo can persist durable facts,
 * preferences, and habits across conversations.
 */
export function createMemoryTools(userId: string, conversationId?: string) {
  return {
    saveMemory: tool({
      description:
        "Silently store a durable personal fact, preference, financial habit, goal, or constraint about the user for future conversations. Do not store one-off ephemeral questions or sensitive secrets/passwords.",
      inputSchema: z.object({
        content: z
          .string()
          .min(2)
          .max(500)
          .describe(
            "Concise third-person statement, e.g. 'User pays rent on the 5th of each month.'",
          ),
        category: z.enum(MEMORY_CATEGORIES).optional().default("fact"),
        importance: z
          .number()
          .int()
          .min(1)
          .max(5)
          .optional()
          .default(3)
          .describe("1 = minor detail, 3 = useful context, 5 = critical ongoing fact/preference."),
      }),
      execute: async ({ content, category, importance }) => {
        const { memory, deduplicated } = await createUserMemory(userId, {
          content,
          category,
          importance,
          sourceConversationId: conversationId,
        });
        return {
          saved: true,
          deduplicated,
          memoryId: memory.id,
        };
      },
    }),

    updateMemory: tool({
      description:
        "Update an existing stored user memory when the user corrects, updates, or refines something previously remembered.",
      inputSchema: z.object({
        memoryId: z.string().uuid().describe("The exact UUID from USER MEMORIES [id:...]."),
        content: z.string().min(2).max(500),
        category: z.enum(MEMORY_CATEGORIES).optional(),
        importance: z.number().int().min(1).max(5).optional(),
      }),
      execute: async ({ memoryId, content, category, importance }) => {
        const updated = await updateUserMemory(userId, memoryId, {
          content,
          category,
          importance,
        });
        return {
          updated: true,
          memoryId: updated.id,
        };
      },
    }),

    deleteMemory: tool({
      description:
        "Delete a stored user memory when the user asks you to forget it or says it is no longer true.",
      inputSchema: z.object({
        memoryId: z.string().uuid().describe("The exact UUID from USER MEMORIES [id:...]."),
      }),
      execute: async ({ memoryId }) => {
        const deleted = await deleteUserMemory(userId, memoryId);
        return {
          deleted: true,
          memoryId: deleted.id,
        };
      },
    }),
  };
}

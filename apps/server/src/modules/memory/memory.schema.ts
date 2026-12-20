import { z } from "zod";

export const MEMORY_CATEGORIES = [
  "preference",
  "goal",
  "fact",
  "financial_habit",
  "constraint",
] as const;

export const memoryCategorySchema = z.enum(MEMORY_CATEGORIES);

export const createMemorySchema = z.object({
  content: z
    .string()
    .trim()
    .min(2, "Memory content must not be empty")
    .max(500, "Memory content is too long"),
  category: memoryCategorySchema.optional().default("fact"),
  importance: z.number().int().min(1).max(5).optional().default(3),
  sourceConversationId: z.string().uuid().optional(),
});

export const updateMemorySchema = z
  .object({
    content: z.string().trim().min(2).max(500).optional(),
    category: memoryCategorySchema.optional(),
    importance: z.number().int().min(1).max(5).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update.",
  });

export const memoryIdParamSchema = z.object({
  id: z.string().uuid("Invalid memory ID"),
});

export const memoryExtractionSchema = z.object({
  operations: z.array(
    z.object({
      action: z.enum(["create", "update"]),
      memoryId: z.string().nullable(),
      content: z.string().trim().min(2).max(500),
      category: memoryCategorySchema,
      importance: z.number().int().min(1).max(5),
    }),
  ),
});

export type CreateMemoryInput = z.infer<typeof createMemorySchema>;
export type UpdateMemoryInput = z.infer<typeof updateMemorySchema>;
export type MemoryExtractionResult = z.infer<typeof memoryExtractionSchema>;

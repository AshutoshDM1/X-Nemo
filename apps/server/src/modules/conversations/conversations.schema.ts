import { z } from "zod";

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export const conversationIdParamSchema = z.object({
  id: z.string().uuid("Invalid conversation ID"),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;

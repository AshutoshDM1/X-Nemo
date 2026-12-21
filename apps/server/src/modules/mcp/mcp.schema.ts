import { z } from "zod";

export const createMcpKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Key name is required")
    .max(60, "Key name must be 60 characters or fewer"),
});

export const mcpKeyIdParamSchema = z.object({
  id: z.string().uuid("Invalid MCP API key ID"),
});

export type CreateMcpKeyInput = z.infer<typeof createMcpKeySchema>;

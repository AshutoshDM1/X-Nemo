import { z } from "zod";
import {
  contributeToGoal,
  createGoal,
  createIncome,
  createTransaction,
  getFinanceSummary,
  listBudgets,
  listGoals,
  listIncomes,
  listTransactions,
  upsertBudget,
} from "../finance/finance.service.js";
import { listNotifications } from "../notifications/notifications.service.js";
import { getOrCreateUserPreferences, updateUserPreferences } from "../user/user.service.js";

const MCP_PROTOCOL_VERSION = "2025-03-26";

type McpToolDef = {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  execute: (userId: string, args: unknown) => Promise<unknown>;
};

const MCP_TOOLS: McpToolDef[] = [
  {
    name: "get_financial_summary",
    description:
      "Get monthly financial summary including income, expenses, available balance, savings, major expenses, budgets, and goals.",
    inputSchema: z.object({
      month: z
        .string()
        .regex(/^\d{4}-\d{2}$/)
        .optional()
        .describe("Optional YYYY-MM month; defaults to current month."),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          month: z
            .string()
            .regex(/^\d{4}-\d{2}$/)
            .optional(),
        })
        .parse(raw ?? {});
      return getFinanceSummary(userId, args.month);
    },
  },
  {
    name: "list_transactions",
    description: "List recorded transactions filtered by type, category, or period.",
    inputSchema: z.object({
      type: z.enum(["all", "income", "expense"]).optional().default("all"),
      category: z.string().optional(),
      period: z.enum(["this_month", "last_month", "all"]).optional().default("this_month"),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          type: z.enum(["all", "income", "expense"]).optional().default("all"),
          category: z.string().optional(),
          period: z.enum(["this_month", "last_month", "all"]).optional().default("this_month"),
        })
        .parse(raw ?? {});
      return listTransactions(userId, args);
    },
  },
  {
    name: "create_transaction",
    description: "Create a new income or expense transaction for the user.",
    inputSchema: z.object({
      type: z.enum(["income", "expense"]),
      amount: z.number().positive(),
      category: z.string().trim().min(1).max(60),
      description: z.string().trim().min(1).max(200),
      date: z.string().optional(),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          type: z.enum(["income", "expense"]),
          amount: z.number().positive(),
          category: z.string().trim().min(1).max(60),
          description: z.string().trim().min(1).max(200),
          date: z.string().optional(),
        })
        .parse(raw);
      return createTransaction(userId, args);
    },
  },
  {
    name: "list_income_sources",
    description: "List all recurring income sources for the user.",
    inputSchema: z.object({}),
    execute: async (userId) => listIncomes(userId),
  },
  {
    name: "create_income_source",
    description: "Add a recurring income source.",
    inputSchema: z.object({
      source: z.string().trim().min(1).max(100),
      amount: z.number().positive(),
      frequency: z.enum(["monthly", "biweekly", "weekly", "annual", "one-time"]).default("monthly"),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          source: z.string().trim().min(1).max(100),
          amount: z.number().positive(),
          frequency: z
            .enum(["monthly", "biweekly", "weekly", "annual", "one-time"])
            .default("monthly"),
        })
        .parse(raw);
      return createIncome(userId, args);
    },
  },
  {
    name: "list_budgets",
    description: "List all monthly category budgets.",
    inputSchema: z.object({}),
    execute: async (userId) => listBudgets(userId),
  },
  {
    name: "upsert_budget",
    description:
      "Create or update a monthly budget limit for a category (e.g., overall, groceries).",
    inputSchema: z.object({
      category: z.string().trim().min(1).max(60),
      monthlyLimit: z.number().positive(),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          category: z.string().trim().min(1).max(60),
          monthlyLimit: z.number().positive(),
        })
        .parse(raw);
      return upsertBudget(userId, args);
    },
  },
  {
    name: "list_savings_goals",
    description: "List all savings goals and current progress.",
    inputSchema: z.object({}),
    execute: async (userId) => listGoals(userId),
  },
  {
    name: "create_savings_goal",
    description: "Create a new savings goal.",
    inputSchema: z.object({
      title: z.string().trim().min(1).max(120),
      targetAmount: z.number().positive(),
      currentAmount: z.number().min(0).optional().default(0),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          title: z.string().trim().min(1).max(120),
          targetAmount: z.number().positive(),
          currentAmount: z.number().min(0).optional().default(0),
        })
        .parse(raw);
      return createGoal(userId, args);
    },
  },
  {
    name: "contribute_to_goal",
    description: "Add a contribution amount to an existing savings goal.",
    inputSchema: z.object({
      goalId: z.string().uuid(),
      amount: z.number().positive(),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          goalId: z.string().uuid(),
          amount: z.number().positive(),
        })
        .parse(raw);
      return contributeToGoal(userId, args.goalId, { amount: args.amount });
    },
  },
  {
    name: "get_notifications",
    description: "Get recent financial alerts and notifications.",
    inputSchema: z.object({
      unreadOnly: z.boolean().optional().default(false),
    }),
    execute: async (userId, raw) => {
      const args = z.object({ unreadOnly: z.boolean().optional().default(false) }).parse(raw ?? {});
      return listNotifications(userId, args.unreadOnly);
    },
  },
  {
    name: "get_user_preferences",
    description: "Get the user's currency and notification preferences.",
    inputSchema: z.object({}),
    execute: async (userId) => getOrCreateUserPreferences(userId),
  },
  {
    name: "update_user_preferences",
    description: "Update the user's default currency or notification/AI preferences.",
    inputSchema: z.object({
      currency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]).optional(),
      aiTipsEnabled: z.boolean().optional(),
      notificationsEnabled: z.boolean().optional(),
    }),
    execute: async (userId, raw) => {
      const args = z
        .object({
          currency: z.enum(["USD", "INR", "EUR", "GBP", "CAD", "AUD"]).optional(),
          aiTipsEnabled: z.boolean().optional(),
          notificationsEnabled: z.boolean().optional(),
        })
        .parse(raw ?? {});
      return updateUserPreferences(userId, args);
    },
  },
];

const MCP_RESOURCES = [
  {
    uri: "nemo://financial-summary",
    name: "Financial Summary",
    description: "Live monthly income, expenses, budgets, and goals snapshot.",
    mimeType: "application/json",
  },
  {
    uri: "nemo://preferences",
    name: "User Preferences",
    description: "Current user currency, notification, and AI settings.",
    mimeType: "application/json",
  },
] as const;

export type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

export async function handleMcpRpc(userId: string, body: JsonRpcRequest) {
  const id = body.id ?? null;
  const method = body.method ?? "";

  if (method === "notifications/initialized" || method.startsWith("notifications/")) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: {
          name: "nemo-finance-mcp",
          version: "1.0.0",
        },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: z.toJSONSchema(t.inputSchema),
        })),
      },
    };
  }

  if (method === "tools/call") {
    const toolName = typeof body.params?.name === "string" ? body.params.name : "";
    const toolDef = MCP_TOOLS.find((t) => t.name === toolName);
    if (!toolDef) {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    }

    try {
      const output = await toolDef.execute(userId, body.params?.arguments ?? {});
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
          isError: false,
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Tool execution failed";
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: message }],
          isError: true,
        },
      };
    }
  }

  if (method === "resources/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { resources: MCP_RESOURCES },
    };
  }

  if (method === "resources/read") {
    const uri = typeof body.params?.uri === "string" ? body.params.uri : "";
    if (uri === "nemo://financial-summary") {
      const summary = await getFinanceSummary(userId);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [{ uri, mimeType: "application/json", text: JSON.stringify(summary, null, 2) }],
        },
      };
    }
    if (uri === "nemo://preferences") {
      const prefs = await getOrCreateUserPreferences(userId);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [{ uri, mimeType: "application/json", text: JSON.stringify(prefs, null, 2) }],
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message: `Unknown resource URI: ${uri}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

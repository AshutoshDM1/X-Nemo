import { getApiBaseUrl } from "@/config/env";
import { apiJson } from "@/lib/api-client";

export type McpToolInfo = {
  name: string;
  description: string;
};

export type McpResourceInfo = {
  uri: string;
  name: string;
  description: string;
};

export type McpServerInfo = {
  name: string;
  version: string;
  protocolVersion: string;
  transport: string;
  endpoint: string;
  headerName: string;
  headerScheme: string;
  altHeaderName: string;
  toolCount: number;
  resourceCount: number;
  tools: McpToolInfo[];
  resources: McpResourceInfo[];
};

export type McpKeyRecord = {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
};

export type CreatedMcpKeyResponse = {
  key: McpKeyRecord;
  apiKey: string;
};

export function getMcpServerUrl(endpoint = "/mcp"): string {
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${getApiBaseUrl()}${normalizedEndpoint}`;
}

export async function getMcpInfo(): Promise<McpServerInfo> {
  return apiJson<McpServerInfo>("/api/v1/mcp/info");
}

export async function listMcpKeys(): Promise<McpKeyRecord[]> {
  const data = await apiJson<{ keys: McpKeyRecord[] }>("/api/v1/mcp/keys");
  return data.keys;
}

export async function createMcpKey(name: string): Promise<CreatedMcpKeyResponse> {
  return apiJson<CreatedMcpKeyResponse>("/api/v1/mcp/keys", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function revokeMcpKey(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiJson<{ deleted: boolean; id: string }>(`/api/v1/mcp/keys/${id}`, {
    method: "DELETE",
  });
}

export function buildMcpSetupPrompt(params: {
  mcpUrl: string;
  apiKey?: string | null;
  toolNames?: string[];
  serverName?: string;
}): string {
  const tokenValue = params.apiKey?.trim() || "<YOUR_NEMO_MCP_API_KEY>";
  const serverName = params.serverName || "nemo-finance";
  const jsonConfig = JSON.stringify(
    {
      mcpServers: {
        [serverName]: {
          url: params.mcpUrl,
          transport: "streamable-http",
          headers: {
            Authorization: `Bearer ${tokenValue}`,
          },
        },
      },
    },
    null,
    2,
  );

  const toolsSection =
    params.toolNames && params.toolNames.length > 0
      ? `\nAvailable tools (${params.toolNames.length}): ${params.toolNames.join(", ")}.`
      : "";

  return [
    "Configure the Nemo Finance MCP server in my AI client using the details below:",
    "",
    `- Server Name: ${serverName}`,
    `- MCP URL: ${params.mcpUrl}`,
    "- Transport: Streamable HTTP (JSON-RPC 2.0 over POST)",
    `- Authorization Header: Authorization: Bearer ${tokenValue}`,
    `- Alternate Header (if Bearer is unsupported): x-api-key: ${tokenValue}`,
    "",
    "JSON configuration snippet:",
    "```json",
    jsonConfig,
    "```",
    toolsSection,
    "",
    "After configuring it, verify the connection by calling `tools/list` (or `get_financial_summary`) and confirm that Nemo Finance tools are ready to use.",
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");
}

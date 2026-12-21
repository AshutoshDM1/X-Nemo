"use client";

import { useState } from "react";

const MCP_SNIPPETS = {
  bearer: `curl -X POST https://<your-nemo-api>/mcp \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <YOUR_NEMO_MCP_API_KEY>" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
  apiKey: `curl -X POST https://<your-nemo-api>/mcp \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: <YOUR_NEMO_MCP_API_KEY>" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
  json: `{
  "mcpServers": {
    "nemo-finance": {
      "url": "https://<your-nemo-api>/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer <YOUR_NEMO_MCP_API_KEY>"
      }
    }
  }
}`,
} as const;

type SnippetTab = keyof typeof MCP_SNIPPETS;

const TAB_LABELS: { id: SnippetTab; label: string }[] = [
  { id: "bearer", label: "Bearer" },
  { id: "apiKey", label: "x-api-key" },
  { id: "json", label: "JSON" },
];

const DOCS_COPY_PROMPT = `Configure the Nemo Finance MCP server in my AI client:

- MCP URL: https://<your-nemo-api>/mcp
- Transport: Streamable HTTP (JSON-RPC 2.0 over POST)
- Auth Header: Authorization: Bearer <YOUR_NEMO_MCP_API_KEY>
- Alternate Header: x-api-key: <YOUR_NEMO_MCP_API_KEY>

After configuring, call tools/list or get_financial_summary to verify the connection.`;

function CopyIcon({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    );
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

export function CopyPromptButton() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DOCS_COPY_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] transition hover:bg-[#F9FAFB]"
    >
      <CopyIcon copied={copied} />
      {copied ? "Copied" : "Copy Prompt"}
    </button>
  );
}

export function McpSnippetBlock() {
  const [tab, setTab] = useState<SnippetTab>("bearer");
  const [copied, setCopied] = useState(false);

  const code = MCP_SNIPPETS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAFAFA]">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4">
        <div className="flex items-center gap-5">
          {TAB_LABELS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`border-b-2 py-2.5 text-xs font-medium transition ${
                  active
                    ? "border-[#111827] text-[#111827]"
                    : "border-transparent text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="rounded-md p-1.5 text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
        >
          <CopyIcon copied={copied} />
        </button>
      </div>

      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-xs leading-relaxed text-[#374151]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "MCP Setup",
  description:
    "Connect external AI clients like Cursor, Claude, and Antigravity to Nemo Finance using the Streamable HTTP MCP server.",
};

const MCP_TOOLS = [
  "get_financial_summary",
  "list_transactions",
  "create_transaction",
  "list_income_sources",
  "create_income_source",
  "list_budgets",
  "upsert_budget",
  "list_savings_goals",
  "create_savings_goal",
  "contribute_to_goal",
  "get_notifications",
  "get_user_preferences",
  "update_user_preferences",
] as const;

const CONFIG_SNIPPET = `{
  "mcpServers": {
    "nemo-finance": {
      "url": "https://<your-nemo-api>/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer <YOUR_NEMO_MCP_API_KEY>"
      }
    }
  }
}`;

export default function McpPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-7 text-[#111827] sm:px-10">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 pb-10">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/nemo-mascot.png"
            alt="Nemo mascot"
            width={30}
            height={30}
            className="rounded-full"
            priority
          />
          <span className="text-lg font-bold tracking-tight text-[#111827]">
            Nemo
          </span>
        </Link>

        <nav className="flex items-center gap-5 text-xs font-semibold text-[#4B5563]">
          <Link href="/docs" className="transition hover:text-[#111827]">
            Docs
          </Link>
          <Link href="/privacy" className="transition hover:text-[#111827]">
            Privacy
          </Link>
          <Link href="/support" className="transition hover:text-[#111827]">
            Support
          </Link>
          <Link
            href="/"
            className="rounded-full bg-[#F5F5F7] px-3.5 py-2 text-[#111827] transition hover:bg-[#E5E7EB]"
          >
            ← Home
          </Link>
        </nav>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 pb-16">
        <section className="space-y-3">
          <span className="inline-block rounded-full bg-[#BFE3FF] px-3 py-1 text-xs font-semibold text-[#111827]">
            MCP Server
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Connect any AI client
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#4B5563]">
            Nemo includes a Streamable HTTP MCP server so external assistants
            can read and update your finances securely using per-user API keys.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Quick Setup</h2>
          <ol className="space-y-2.5 rounded-2xl bg-[#F5F5F7] p-5 text-[13px] leading-relaxed text-[#374151]">
            <li>
              <span className="font-semibold text-[#111827]">1.</span> Open the
              Nemo app →{" "}
              <span className="font-semibold text-[#111827]">
                Settings → MCP Server & API Keys
              </span>
              .
            </li>
            <li>
              <span className="font-semibold text-[#111827]">2.</span> Tap{" "}
              <span className="font-semibold text-[#111827]">Create Key</span>{" "}
              and copy your token (shown once, stored as a SHA-256 hash).
            </li>
            <li>
              <span className="font-semibold text-[#111827]">3.</span> Tap{" "}
              <span className="font-semibold text-[#111827]">
                Copy Setup Prompt
              </span>{" "}
              and paste it into your AI client.
            </li>
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Config Snippet</h2>
          <pre className="overflow-x-auto rounded-2xl bg-[#111827] p-5 font-mono text-xs leading-relaxed text-[#F9FAFB]">
            <code>{CONFIG_SNIPPET}</code>
          </pre>
          <p className="text-xs text-[#6B7280]">
            Clients that do not support Bearer headers can pass{" "}
            <code className="rounded bg-[#F5F5F7] px-1.5 py-0.5 font-mono">
              x-api-key
            </code>{" "}
            instead.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">
            Available Tools ({MCP_TOOLS.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {MCP_TOOLS.map((tool) => (
              <code
                key={tool}
                className="rounded-full bg-[#F5F5F7] px-3 py-1.5 font-mono text-xs font-medium text-[#111827]"
              >
                {tool}
              </code>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Resources</h2>
          <div className="flex flex-wrap gap-2">
            <code className="rounded-full bg-[#B3F7D0] px-3 py-1.5 font-mono text-xs font-medium text-[#065F46]">
              nemo://financial-summary
            </code>
            <code className="rounded-full bg-[#FEF09C] px-3 py-1.5 font-mono text-xs font-medium text-[#111827]">
              nemo://preferences
            </code>
          </div>
        </section>
      </div>
    </main>
  );
}

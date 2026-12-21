import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "Overview of Nemo features including AI chat, voice onboarding, bank statement import, Money Manager, MCP server, and tech stack.",
};

const FEATURE_GROUPS = [
  {
    title: "Onboarding & Profile",
    dot: "bg-[#FEF09C]",
    items: [
      "Voice-guided AI onboarding asking one question at a time, including default currency (USD, INR, EUR, GBP, CAD, AUD).",
      "Manual multi-step onboarding form with live checklist and Update Answers editing.",
      "App-wide currency synchronization across onboarding, dashboard, Money Manager, Settings, and AI tools.",
    ],
  },
  {
    title: "Money Manager",
    dot: "bg-[#B3F7D0]",
    items: [
      "Three-bucket model: Income Sources (recurring), Major Expenses (monthly bills), and Transactions (credit/debit ledger).",
      "Create, edit, and delete transactions, income sources, major expenses, budgets, and goals with confirmation dialogs.",
      "PDF bank statement analyzer with merchant categorization, strict UPI exclusion from income sources, and opt-in payroll detection.",
      "Case-insensitive overall and category budgets with overspend tracking, plus savings goals with progress rings and quick contributions.",
    ],
  },
  {
    title: "Nemo AI Chat & Voice",
    dot: "bg-[#BFE3FF]",
    items: [
      "Streaming text chat and hands-free voice chat powered by Whisper transcription.",
      "Interactive UI cards: confirmation prompts, single/multi selection, amount input, quick transaction entry, and visual budget breakdowns.",
      "Quick-reply pills, retry button for failed turns, conversation history, and purchase affordability / goal projection tools.",
      "Real-time web search and page scraping with source citations, backed by a GPT-first 4-model fallback chain.",
    ],
  },
  {
    title: "Memories & Mascot",
    dot: "bg-[#F3BAFF]",
    items: [
      "Background memory extraction for preferences, goals, habits, facts, and constraints (editable in Settings).",
      "Interactive Nemo mascot with expressions, 8-direction gaze, reaction symbols, and a toggleable thinking cloud.",
    ],
  },
  {
    title: "MCP Server",
    dot: "bg-[#111827]",
    items: [
      "Built-in Streamable HTTP MCP endpoint (/mcp) with 13 finance & preference tools and 2 resources.",
      "Per-user SHA-256 hashed API keys managed in Settings → MCP Server & API Keys.",
      "Supports Authorization: Bearer <key> and x-api-key headers, plus a one-tap Copy Setup Prompt for external AI clients.",
    ],
  },
  {
    title: "Notifications & Settings",
    dot: "bg-[#E5E7EB]",
    items: [
      "In-app notifications, scheduled reminders, and Expo push notification preferences.",
      "Smart AI Insights switch, currency picker, chat history clearing, and Better Auth session management.",
    ],
  },
] as const;

const TECH_STACK = [
  {
    layer: "Mobile",
    stack:
      "Expo 58, React Native, Expo Router, HeroUI Native, Uniwind, Zustand",
  },
  { layer: "Web", stack: "Next.js (App Router), React, Tailwind CSS" },
  {
    layer: "Backend",
    stack: "Express 5, TypeScript, Zod v4, Streamable HTTP MCP",
  },
  { layer: "Database & Auth", stack: "PostgreSQL, Drizzle ORM, Better Auth" },
  { layer: "Queues", stack: "Redis, BullMQ" },
  {
    layer: "AI & Search",
    stack: "Vercel AI SDK, AI Gateway (GPT + Gemini), Whisper, Tavily",
  },
  { layer: "Tooling", stack: "pnpm Workspaces, Biome, Docker Compose" },
] as const;

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-7 text-[#111827] sm:px-10">
      {/* Header */}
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

        <Link
          href="/"
          className="rounded-full bg-[#F5F5F7] px-4 py-2 text-xs font-semibold text-[#111827] transition hover:bg-[#E5E7EB]"
        >
          ← Back
        </Link>
      </header>

      {/* Content */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-12 pb-16">
        <section className="space-y-3">
          <span className="inline-block rounded-full bg-[#FFF08A] px-3 py-1 text-xs font-semibold text-[#111827]">
            Docs
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Nemo Overview
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#4B5563]">
            Minimal reference of Nemo&apos;s mobile app, AI agent, MCP server,
            and tech stack.
          </p>
        </section>

        {/* Features */}
        <section className="space-y-5">
          <h2 className="text-lg font-bold tracking-tight">Features</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FEATURE_GROUPS.map((group) => (
              <div
                key={group.title}
                className="flex flex-col gap-3 rounded-2xl bg-[#F5F5F7] p-5"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${group.dot}`} />
                  <h3 className="text-sm font-bold text-[#111827]">
                    {group.title}
                  </h3>
                </div>
                <ul className="space-y-2 text-[13px] leading-relaxed text-[#374151]">
                  {group.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#9CA3AF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* MCP Quick Reference */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight">
            MCP Quick Reference
          </h2>
          <div className="space-y-2 rounded-2xl bg-[#F5F5F7] p-5 text-[13px] text-[#374151]">
            <p>
              <span className="font-semibold text-[#111827]">Endpoint:</span>{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                POST /mcp
              </code>
            </p>
            <p>
              <span className="font-semibold text-[#111827]">Auth:</span>{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                Authorization: Bearer nemo_mcp_…
              </code>{" "}
              or{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                x-api-key
              </code>
            </p>
            <p>
              <span className="font-semibold text-[#111827]">Resources:</span>{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                nemo://financial-summary
              </code>
              ,{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                nemo://preferences
              </code>
            </p>
          </div>
        </section>

        {/* Tech Stack */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight">Tech Stack</h2>
          <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl bg-[#F5F5F7]">
            {TECH_STACK.map((row) => (
              <div
                key={row.layer}
                className="flex flex-col gap-1 px-5 py-3.5 text-[13px] sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="font-semibold text-[#111827]">
                  {row.layer}
                </span>
                <span className="text-[#4B5563] sm:text-right">
                  {row.stack}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

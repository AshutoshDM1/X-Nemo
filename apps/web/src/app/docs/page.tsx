import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  CopyPromptButton,
  McpSnippetBlock,
} from "@/components/docs-copy-controls";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "Overview of Nemo features including AI chat, voice onboarding, bank statement import, Money Manager, MCP server, and tech stack.",
};

const TOC = [
  { id: "onboarding", label: "Onboarding" },
  { id: "money-manager", label: "Money Manager" },
  { id: "ai-chat", label: "AI Chat & Voice" },
  { id: "memories", label: "Memories & Mascot" },
  { id: "mcp-server", label: "MCP Server" },
  { id: "notifications", label: "Notifications" },
  { id: "tech-stack", label: "Tech Stack" },
  { id: "security", label: "Security" },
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
    <main className="min-h-screen bg-white text-[#111827]">
      {/* Minimal Top Bar */}
      <header className="border-b border-[#F3F4F6] px-6 py-4 sm:px-10">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/nemo-mascot.png"
              alt="Nemo mascot"
              width={28}
              height={28}
              className="rounded-full"
              priority
            />
            <span className="text-base font-bold tracking-tight text-[#111827]">
              Nemo
            </span>
          </Link>

          <nav className="flex items-center gap-5 text-xs font-medium text-[#6B7280]">
            <Link href="/mcp" className="transition hover:text-[#111827]">
              MCP
            </Link>
            <Link href="/privacy" className="transition hover:text-[#111827]">
              Privacy
            </Link>
            <Link href="/support" className="transition hover:text-[#111827]">
              Support
            </Link>
            <Link href="/" className="transition hover:text-[#111827]">
              Home
            </Link>
          </nav>
        </div>
      </header>

      {/* Docs Layout: Sticky Left TOC + Clean Right Article */}
      <div className="mx-auto flex w-full max-w-5xl gap-12 px-6 py-12 sm:px-10">
        {/* Left Sidebar TOC */}
        <aside className="hidden w-44 shrink-0 md:block">
          <div className="sticky top-10 space-y-3">
            <p className="text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">
              On This Page
            </p>
            <nav className="flex flex-col gap-2">
              {TOC.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="text-[13px] text-[#6B7280] transition hover:text-[#111827]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <article className="min-w-0 max-w-2xl flex-1 space-y-11">
          {/* Page Header */}
          <div className="space-y-4 border-b border-[#E5E7EB] pb-8">
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl font-bold tracking-tight text-[#111827] sm:text-4xl">
                Nemo Docs
              </h1>
              <CopyPromptButton />
            </div>
            <p className="text-[15px] leading-relaxed text-[#4B5563]">
              Minimal reference for Nemo&apos;s mobile app, AI chat, bank
              statement import, MCP server, and backend stack.
            </p>
          </div>

          {/* Onboarding */}
          <section id="onboarding" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Onboarding
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Set up your financial profile by voice or manual form. Default
              currency syncs across the entire app and AI tools.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[#4B5563]">
              <li>
                Voice-guided AI onboarding asking one question at a time
                (including{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  USD
                </code>
                ,{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  INR
                </code>
                ,{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  EUR
                </code>
                ,{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  GBP
                </code>
                ,{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  CAD
                </code>
                ,{" "}
                <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                  AUD
                </code>
                ).
              </li>
              <li>
                Manual multi-step onboarding form with live checklist and Update
                Answers.
              </li>
            </ul>
          </section>

          {/* Money Manager */}
          <section id="money-manager" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Money Manager
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Finances are organized into three distinct buckets so imports
              never overwrite your declared baseline.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[#4B5563]">
              <li>
                <span className="font-medium text-[#111827]">
                  Income Sources
                </span>{" "}
                — recurring income entered manually (or opted in from payroll
                credits).
              </li>
              <li>
                <span className="font-medium text-[#111827]">
                  Major Expenses
                </span>{" "}
                — recurring monthly bills such as rent and utilities.
              </li>
              <li>
                <span className="font-medium text-[#111827]">Transactions</span>{" "}
                — full debit/credit ledger with confirmation dialogs before
                deleting any record.
              </li>
              <li>
                PDF bank statement import with automatic merchant categorization
                and strict UPI exclusion from income sources.
              </li>
              <li>
                Case-insensitive overall and category budgets, overspend alerts,
                and savings goals with progress rings and quick contributions.
              </li>
            </ul>
          </section>

          {/* AI Chat & Voice */}
          <section id="ai-chat" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              AI Chat & Voice
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Chat by text or hands-free voice (Whisper transcription) with live
              streaming, tool execution, and interactive human-in-the-loop UI
              cards.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[#4B5563]">
              <li>
                Interactive cards: confirmation prompts, single/multi selection,
                amount input, quick transaction entry, and visual budget
                breakdowns.
              </li>
              <li>
                Quick-reply pills, retry button for failed turns, conversation
                history, affordability checks, and goal projections.
              </li>
              <li>
                Real-time web search and URL scraping (Tavily) with source
                citations, backed by a GPT-first 4-model fallback chain.
              </li>
            </ul>
          </section>

          {/* Memories & Mascot */}
          <section id="memories" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Memories & Mascot
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Durable preferences, goals, habits, facts, and constraints are
              extracted in the background via Redis/BullMQ and can be edited
              anytime from Settings. The Nemo mascot supports expressions,
              8-direction gaze, reaction symbols, and a toggleable thinking
              cloud.
            </p>
          </section>

          {/* MCP Server */}
          <section id="mcp-server" className="scroll-mt-10 space-y-4">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              MCP Server
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Generate a per-user API key from{" "}
              <span className="font-medium text-[#111827]">
                Settings → MCP Server &amp; API Keys
              </span>
              , then connect any external AI client to{" "}
              <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs">
                POST /mcp
              </code>{" "}
              (13 tools, 2 resources):
            </p>

            <McpSnippetBlock />
          </section>

          {/* Notifications */}
          <section id="notifications" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Notifications
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              Manage budget reminders, goal reminders, spending alerts, monthly
              summaries, and Smart AI Insights (linked to the mascot thinking
              cloud) from Settings.
            </p>
          </section>

          {/* Tech Stack */}
          <section id="tech-stack" className="scroll-mt-10 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Tech Stack
            </h2>
            <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB]">
              {TECH_STACK.map((row) => (
                <div
                  key={row.layer}
                  className="flex flex-col gap-1 px-4 py-3 text-[13px] sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-medium text-[#111827]">
                    {row.layer}
                  </span>
                  <span className="text-[#4B5563] sm:text-right">
                    {row.stack}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Security */}
          <section id="security" className="scroll-mt-10 space-y-3 pb-6">
            <h2 className="text-xl font-semibold tracking-tight text-[#111827]">
              Security
            </h2>
            <p className="text-[14px] leading-relaxed text-[#4B5563]">
              MCP API keys are shown once at creation and stored as SHA-256
              hashes. All finance, memory, and conversation records are strictly
              scoped per authenticated Better Auth user, and revoking a key
              disconnects external clients immediately.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}

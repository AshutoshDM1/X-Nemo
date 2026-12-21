import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How Nemo handles your financial data, bank statements, AI chats, and MCP keys.",
};

const PRIVACY_ITEMS = [
  {
    title: "Your Data Stays Scoped",
    body: "Transactions, income sources, major expenses, budgets, goals, and memories are stored privately per authenticated user account.",
  },
  {
    title: "Bank Statement Imports",
    body: "Uploaded PDF statements are analyzed to categorize transactions and never overwrite your declared income sources or financial goals without your opt-in.",
  },
  {
    title: "MCP API Key Security",
    body: "Per-user MCP keys are shown only once at creation and stored as SHA-256 hashes. Revoking a key disconnects external AI clients immediately.",
  },
  {
    title: "User Controls",
    body: "You can edit or clear memories, delete conversation history, revoke MCP keys, and remove financial records anytime from the app.",
  },
] as const;

export default function PrivacyPage() {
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
          <Link href="/mcp" className="transition hover:text-[#111827]">
            MCP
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
          <span className="inline-block rounded-full bg-[#B3F7D0] px-3 py-1 text-xs font-semibold text-[#065F46]">
            Privacy
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Privacy & Data
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#4B5563]">
            Short summary of how Nemo stores and protects your information.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PRIVACY_ITEMS.map((item) => (
            <div
              key={item.title}
              className="space-y-2 rounded-2xl bg-[#F5F5F7] p-5"
            >
              <h2 className="text-sm font-bold text-[#111827]">{item.title}</h2>
              <p className="text-[13px] leading-relaxed text-[#4B5563]">
                {item.body}
              </p>
            </div>
          ))}
        </section>

        <p className="text-xs text-[#6B7280]">
          Questions? Reach out on the{" "}
          <Link
            href="/support"
            className="font-semibold text-[#111827] underline"
          >
            Support page
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

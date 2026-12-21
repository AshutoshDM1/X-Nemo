import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support",
  description: "Get help with Nemo and connect with the creator.",
};

const CREATOR_LINKS = [
  { label: "Portfolio", href: "https://www.ashutoshtiwari.is-a.dev/" },
  { label: "X / Twitter", href: "https://x.com/AshutoshDM_1" },
  { label: "GitHub", href: "https://github.com/AshutoshDM1" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ashutosh-tiwari-8931b82b8/",
  },
  { label: "Email", href: "mailto:ashutosh0tiwari@gmail.com" },
] as const;

const FAQ_ITEMS = [
  {
    q: "How do I change my default currency?",
    a: "Go to Settings → Default Currency. Changes sync across the dashboard, Money Manager, and AI tools.",
  },
  {
    q: "Will importing a bank statement overwrite my income?",
    a: "No. Statement rows go into Transactions, and UPI credits are excluded from Income Sources unless you opt in.",
  },
  {
    q: "Where do I create an MCP API key?",
    a: "Open Settings → MCP Server & API Keys in the mobile app and copy the generated setup prompt.",
  },
] as const;

export default function SupportPage() {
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
          <Link href="/privacy" className="transition hover:text-[#111827]">
            Privacy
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
          <span className="inline-block rounded-full bg-[#F3BAFF] px-3 py-1 text-xs font-semibold text-[#111827]">
            Support
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Help & Creator
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#4B5563]">
            Quick answers and links to reach Ashutosh Tiwari, the creator of
            Nemo.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Quick FAQ</h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="space-y-1.5 rounded-2xl bg-[#F5F5F7] p-5"
              >
                <h3 className="text-sm font-bold text-[#111827]">{item.q}</h3>
                <p className="text-[13px] leading-relaxed text-[#4B5563]">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight">Connect</h2>
          <div className="flex flex-wrap gap-2.5">
            {CREATOR_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target={item.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={
                  item.href.startsWith("mailto:")
                    ? undefined
                    : "noopener noreferrer"
                }
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#111827] px-5 text-xs font-semibold text-white transition hover:bg-[#374151]"
              >
                {item.label} ↗
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

import Image from "next/image";

const ANDROID_BUILD_URL =
  "https://expo.dev/accounts/downloadmaster1/projects/nemo/builds/d66315f0-13ae-4c5d-a513-2587a2514c11";

const HIGHLIGHTS = [
  {
    title: "Voice & AI Chat",
    description: "Log expenses & ask Nemo naturally.",
    bg: "bg-[#FCEBFF]",
  },
  {
    title: "Budgets & Goals",
    description: "Track limits and savings milestones.",
    bg: "bg-[#E7FAEE]",
  },
  {
    title: "PDF Statements",
    description: "Import bank transactions in seconds.",
    bg: "bg-[#DCEBFF]",
  },
] as const;

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-white px-6 py-8 text-[#111827]">
      {/* Subtle corner pastel blobs matching mobile splash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#DCEBFF]/70 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#FEF09C]/70 blur-2xl"
      />

      {/* Minimal Header */}
      <header className="relative z-10 flex w-full max-w-3xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Image
            src="/nemo-mascot.png"
            alt="Nemo mascot"
            width={34}
            height={34}
            className="rounded-full"
            priority
          />
          <span className="text-lg font-bold tracking-tight">Nemo</span>
        </div>

        <span className="rounded-full bg-[#F5F5F7] px-3.5 py-1 text-xs font-semibold text-[#4B5563]">
          v1.0 · Android APK
        </span>
      </header>

      {/* Center Hero */}
      <section className="relative z-10 my-auto flex w-full max-w-xl flex-col items-center py-10 text-center">
        <div className="mb-6 flex h-28 w-28 items-center justify-center rounded-[32px] bg-[#F5F5F7] p-3 shadow-xs">
          <Image
            src="/nemo-mascot.png"
            alt="Nemo AI finance companion"
            width={92}
            height={92}
            priority
          />
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl">
          Your money,{" "}
          <span className="mt-1 inline-block rounded-full bg-[#FEF09C] px-4 py-0.5">
            in control.
          </span>
        </h1>

        <p className="mt-4 max-w-md text-base leading-relaxed text-[#4B5563]">
          Track spending, set monthly budgets, and manage your finances with
          Nemo right from your phone.
        </p>

        {/* Download Actions */}
        <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href={ANDROID_BUILD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#111827] px-7 text-sm font-semibold text-white transition hover:bg-[#1F2937]"
          >
            Download for Android
          </a>

          <span className="inline-flex h-12 items-center justify-center rounded-full bg-[#F5F5F7] px-6 text-sm font-semibold text-[#6B7280]">
            iOS · Coming Soon
          </span>
        </div>

        {/* 3 Compact Feature Cards */}
        <div className="mt-10 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <div key={item.title} className={`rounded-3xl p-4 ${item.bg}`}>
              <h2 className="text-sm font-bold text-[#111827]">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#374151]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 text-xs font-medium text-[#9CA3AF]">
        Nemo Personal Finance
      </footer>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";

const ANDROID_BUILD_URL =
  "https://drive.google.com/file/d/1Ty6DlAoYHULkzZzPejLHksB4T6RK-iAy/view?usp=drive_link";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-white px-6 py-7 text-[#111827] sm:px-12">
      {/* Top-Right Sky-Blue Organic Shape */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        className="pointer-events-none absolute -top-12 -right-12 h-64 w-64 sm:h-80 sm:w-80"
        fill="none"
      >
        <path
          d="M90 10C155 -10 250 15 295 75C340 135 335 235 280 275C225 315 145 275 110 215C75 155 25 30 90 10Z"
          fill="#AEE2FF"
        />
      </svg>

      {/* Bottom-Left Pastel-Yellow Organic Shape */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 sm:h-80 sm:w-80"
        fill="none"
      >
        <path
          d="M20 75C75 30 175 45 235 105C295 165 300 265 245 305C190 345 85 330 35 275C-15 220 -35 120 20 75Z"
          fill="#FFF199"
        />
      </svg>

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Image
            src="/nemo-mascot.png"
            alt="Nemo mascot"
            width={34}
            height={34}
            className="rounded-full"
            priority
          />
          <span className="text-xl font-bold tracking-tight text-[#111827]">
            Nemo
          </span>
        </div>

        <nav className="flex items-center gap-5 text-sm font-medium text-[#111827] sm:gap-7">
          <Link href="/docs" className="transition hover:text-[#1070FF]">
            Docs
          </Link>
          <Link href="/mcp" className="transition hover:text-[#1070FF]">
            MCP
          </Link>
          <Link
            href="/privacy"
            className="hidden transition hover:text-[#1070FF] sm:inline"
          >
            Privacy
          </Link>
          <Link href="/support" className="transition hover:text-[#1070FF]">
            Support
          </Link>
          <Link href="/mcp" className="transition hover:text-[#1070FF]">
            MCP
          </Link>
          <Link
            href="/privacy"
            className="hidden transition hover:text-[#1070FF] sm:inline"
          >
            Privacy
          </Link>
          <Link href="/support" className="transition hover:text-[#1070FF]">
            Support
          </Link>
        </nav>

        <a
          href={ANDROID_BUILD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center rounded-full bg-[#1070FF] px-5 text-xs font-semibold text-white transition hover:bg-[#0B5ED7]"
        >
          Get the App →
        </a>
      </header>

      {/* Hero Section */}
      <section
        id="download"
        className="relative z-10 mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 py-10 md:grid-cols-2"
      >
        {/* Hero Left */}
        <div className="flex flex-col items-start text-left">
          <h1 className="mt-5 text-2xl leading-[1.12] font-bold tracking-tight text-[#111827] sm:text-5xl lg:text-6xl">
            Your money,
            <br />
            <span className="mt-1.5 inline-block rounded-full bg-[#FFF08A] px-4 py-0.5">
              in control.
            </span>
          </h1>

          <p className="mt-5 max-w-sm text-base leading-relaxed text-[#4B5563]">
            Track, plan and grow your finances with Nemo.
          </p>

          {/* Download Actions */}
          <div className="mt-7 flex w-full flex-wrap items-center gap-3">
            <a
              href={ANDROID_BUILD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1070FF] px-6 text-sm font-semibold text-white transition hover:bg-[#0B5ED7]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M17.523 15.341a1.003 1.003 0 1 1 0-2.006 1.003 1.003 0 0 1 0 2.006m-11.046 0a1.003 1.003 0 1 1 0-2.006 1.003 1.003 0 0 1 0 2.006m11.404-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152L17.136 8.95a12.3 12.3 0 0 0-10.272 0L4.842 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.185.343 14.66 0 18.76h24c-.344-4.1-2.689-7.575-6.119-9.439" />
              </svg>
              Get for Android
            </a>

            <span className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-6 text-sm font-semibold text-[#111827]">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="#4B5563"
                aria-hidden="true"
              >
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.05.62-2.71 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.07-.53 2.71-1.3" />
              </svg>
              Coming Soon
            </span>
          </div>
        </div>

        {/* Hero Right: Mascot + Surrounding Pastel Icon Tiles */}
        <div className="relative mx-auto flex h-80 w-80 items-center justify-center sm:h-96 sm:w-96">
          {/* Top-right blue radial accent dashes */}
          <div className="pointer-events-none absolute top-4 right-14 flex items-end gap-2">
            <span className="h-7 w-1.5 -rotate-12 rounded-full bg-[#1070FF]" />
            <span className="h-8 w-1.5 rotate-18 rounded-full bg-[#1070FF]" />
            <span className="h-6 w-1.5 rotate-45 rounded-full bg-[#1070FF]" />
          </div>

          {/* Top-left Yellow Wallet Tile */}
          <div className="pointer-events-none absolute top-5 left-12 z-0 flex h-[76px] w-[76px] -rotate-12 items-center justify-center rounded-2xl bg-[#FFF199] shadow-xs">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#111827"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
              <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
            </svg>
          </div>

          {/* Middle-left Lavender Bar Chart Tile */}
          <div className="pointer-events-none absolute top-32 left-2 z-0 flex h-[76px] w-[76px] rotate-12 items-center justify-center rounded-2xl bg-[#F9D5FF] shadow-xs">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="4"
                y="13"
                width="3.5"
                height="7"
                rx="1.2"
                fill="#4A044E"
              />
              <rect
                x="10.25"
                y="8"
                width="3.5"
                height="12"
                rx="1.2"
                fill="#4A044E"
              />
              <rect
                x="16.5"
                y="4"
                width="3.5"
                height="16"
                rx="1.2"
                fill="#4A044E"
              />
            </svg>
          </div>

          {/* Middle-right Mint Pie Chart Tile */}
          <div className="pointer-events-none absolute top-28 right-2 z-0 flex h-[76px] w-[76px] -rotate-12 items-center justify-center rounded-2xl bg-[#C7F9CC] shadow-xs">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#14532D"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
              <path d="M22 12A10 10 0 0 0 12 2v10z" />
            </svg>
          </div>

          {/* Mascot Centerpiece */}
          <Image
            src="/nemo-mascot.png"
            alt="Nemo AI finance companion"
            width={300}
            height={300}
            className="relative z-10"
            priority
          />

          {/* Soft Blue Shadow Underneath Mascot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 z-0 h-5 w-44 rounded-full bg-[#1070FF]/15 blur-md"
          />

          {/* Bottom-right Sky-Blue Receipt Tile (in front) */}
          <div className="pointer-events-none absolute right-14 bottom-6 z-20 flex h-[76px] w-[76px] rotate-12 items-center justify-center rounded-2xl bg-[#BCE6FF] shadow-sm">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#111827"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 7h8" />
              <path d="M8 11h8" />
              <path d="M8 15h5" />
            </svg>
          </div>
        </div>
      </section>

      {/* Bottom 3 Highlights */}
      <section
        id="features"
        className="relative z-10 mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-10 pb-4 sm:gap-16"
      >
        <div id="support" className="flex flex-col items-center gap-2.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3E8FF]">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect x="4" y="13" width="3.5" height="7" rx="1" fill="#A855F7" />
              <rect
                x="10.25"
                y="8"
                width="3.5"
                height="12"
                rx="1"
                fill="#A855F7"
              />
              <rect
                x="16.5"
                y="4"
                width="3.5"
                height="16"
                rx="1"
                fill="#A855F7"
              />
            </svg>
          </div>
          <span className="text-sm font-bold text-[#111827]">
            Track Expenses
          </span>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7]">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#16A34A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="1.5" fill="#16A34A" />
            </svg>
          </div>
          <span className="text-sm font-bold text-[#111827]">Set Goals</span>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F2FE]">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span className="text-sm font-bold text-[#111827]">Save More</span>
        </div>
      </section>
    </main>
  );
}

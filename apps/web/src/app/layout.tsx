import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Nemo AI",
    template: "%s | Nemo",
  },
  description:
    "Track spending, import PDF bank statements, set monthly budgets, and grow your savings with Nemo, your AI-powered personal finance companion.",
  applicationName: "Nemo",
  keywords: [
    "personal finance",
    "expense tracker",
    "budgeting app",
    "AI finance companion",
    "bank statement analyzer",
    "savings goals",
    "Nemo",
  ],
  authors: [{ name: "Nemo" }],
  creator: "Nemo",
  openGraph: {
    type: "website",
    title: "Nemo — Your money, in control.",
    description:
      "Track spending, import PDF bank statements, set monthly budgets, and grow your savings with Nemo.",
    siteName: "Nemo",
    images: [
      {
        url: "/nemo-mascot.png",
        width: 512,
        height: 512,
        alt: "Nemo AI Personal Finance Companion",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Nemo — Your money, in control.",
    description:
      "Track spending, import PDF bank statements, set monthly budgets, and grow your savings with Nemo.",
    images: ["/nemo-mascot.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        plusJakartaSans.variable,
      )}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

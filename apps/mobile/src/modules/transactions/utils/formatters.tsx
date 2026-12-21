import type { ReactNode } from "react";
import { Bag, Bolt, Car, Cart, Cup, Home, Music, Wallet } from "reicon-react-native";

export const ACTIVITY_BADGE_COLORS = [
  { bg: "bg-[#F6C8FF]", hex: "#F6C8FF" }, // Pink (Monthly Spend)
  { bg: "bg-[#FEF09C]", hex: "#FEF09C" }, // Yellow (Budget / Subscriptions)
  { bg: "bg-[#C2F7D9]", hex: "#C2F7D9" }, // Mint Green (Monthly Income)
  { bg: "bg-[#BFE3FF]", hex: "#BFE3FF" }, // Sky Blue (Groceries / Cashflow)
  { bg: "bg-[#FFE6D5]", hex: "#FFE6D5" }, // Soft Peach
  { bg: "bg-[#E9D5FF]", hex: "#E9D5FF" }, // Soft Lavender
  { bg: "bg-[#FFD4DF]", hex: "#FFD4DF" }, // Soft Rose
  { bg: "bg-[#CCFBF1]", hex: "#CCFBF1" }, // Soft Aqua
  { bg: "bg-[#FDE68A]", hex: "#FDE68A" }, // Warm Apricot
  { bg: "bg-[#DBEAFE]", hex: "#DBEAFE" }, // Periwinkle
] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getCurrencySymbol(currency?: string | null): string {
  switch (currency) {
    case "INR":
      return "₹";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    default:
      return "$";
  }
}

export function formatMoney(amount: number, currency = "USD"): string {
  const symbol = getCurrencySymbol(currency);
  return `${symbol}${Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getCategoryIcon(category: string, isIncome: boolean): ReactNode {
  const normalized = category.toLowerCase();
  if (
    isIncome ||
    normalized.includes("salary") ||
    normalized.includes("income") ||
    normalized.includes("bonus") ||
    normalized.includes("refund")
  ) {
    return <Wallet size={18} color="#111827" />;
  }
  if (
    normalized.includes("food") ||
    normalized.includes("dining") ||
    normalized.includes("cafe") ||
    normalized.includes("coffee") ||
    normalized.includes("tea") ||
    normalized.includes("drink") ||
    normalized.includes("restaurant")
  ) {
    return <Cup size={18} color="#111827" />;
  }
  if (
    normalized.includes("sub") ||
    normalized.includes("music") ||
    normalized.includes("stream") ||
    normalized.includes("entertain") ||
    normalized.includes("movie") ||
    normalized.includes("game")
  ) {
    return <Music size={18} color="#111827" />;
  }
  if (
    normalized.includes("transport") ||
    normalized.includes("uber") ||
    normalized.includes("travel") ||
    normalized.includes("cab") ||
    normalized.includes("fuel") ||
    normalized.includes("gas") ||
    normalized.includes("flight")
  ) {
    return <Car size={18} color="#111827" />;
  }
  if (
    normalized.includes("shop") ||
    normalized.includes("groc") ||
    normalized.includes("mart") ||
    normalized.includes("store")
  ) {
    return <Cart size={18} color="#111827" />;
  }
  if (
    normalized.includes("bill") ||
    normalized.includes("util") ||
    normalized.includes("electric") ||
    normalized.includes("internet") ||
    normalized.includes("phone") ||
    normalized.includes("recharge")
  ) {
    return <Bolt size={18} color="#111827" />;
  }
  if (
    normalized.includes("home") ||
    normalized.includes("rent") ||
    normalized.includes("housing")
  ) {
    return <Home size={18} color="#111827" />;
  }
  return <Bag size={18} color="#111827" />;
}

export function getCategoryBadge(
  category: string,
  isIncome: boolean,
  colorIndex?: number,
): { bg: string; bgColor: string; icon: ReactNode } {
  const icon = getCategoryIcon(category, isIncome);

  if (typeof colorIndex === "number" && colorIndex >= 0) {
    const paletteColor = ACTIVITY_BADGE_COLORS[colorIndex % ACTIVITY_BADGE_COLORS.length];
    return { bg: paletteColor.bg, bgColor: paletteColor.hex, icon };
  }

  const normalized = category.toLowerCase();
  if (isIncome || normalized.includes("salary") || normalized.includes("income")) {
    return { bg: "bg-[#FEF09C]", bgColor: "#FEF09C", icon };
  }
  if (normalized.includes("food") || normalized.includes("dining") || normalized.includes("cafe")) {
    return { bg: "bg-[#FFE6D5]", bgColor: "#FFE6D5", icon };
  }
  if (normalized.includes("sub") || normalized.includes("music") || normalized.includes("stream")) {
    return { bg: "bg-[#C2F7D9]", bgColor: "#C2F7D9", icon };
  }
  if (
    normalized.includes("transport") ||
    normalized.includes("uber") ||
    normalized.includes("travel")
  ) {
    return { bg: "bg-[#E9D5FF]", bgColor: "#E9D5FF", icon };
  }
  if (normalized.includes("shop") || normalized.includes("groc")) {
    return { bg: "bg-[#BFE3FF]", bgColor: "#BFE3FF", icon };
  }
  if (normalized.includes("bill") || normalized.includes("util")) {
    return { bg: "bg-[#FFD4DF]", bgColor: "#FFD4DF", icon };
  }
  if (normalized.includes("home") || normalized.includes("rent")) {
    return { bg: "bg-[#F6C8FF]", bgColor: "#F6C8FF", icon };
  }

  const fallback = ACTIVITY_BADGE_COLORS[hashString(normalized) % ACTIVITY_BADGE_COLORS.length];
  return { bg: fallback.bg, bgColor: fallback.hex, icon };
}

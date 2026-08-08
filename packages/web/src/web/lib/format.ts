import { formatDistanceToNowStrict } from "date-fns";

export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return (n / 1000).toFixed(n % 1000 >= 100 ? 1 : 0).replace(/\.0$/, "") + "k";
  return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "m";
}

export function timeAgo(date: Date | number | string): string {
  try {
    return formatDistanceToNowStrict(new Date(date), { addSuffix: true });
  } catch {
    return "";
  }
}

export function money(n?: number | null): string {
  if (n == null) return "";
  return "$" + (Number.isInteger(n) ? n : n.toFixed(2));
}

export const CATEGORIES = [
  "Featured Discounts",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Dessert",
  "Drinks",
  "Best Hotels",
] as const;

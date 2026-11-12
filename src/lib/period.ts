import { addDays, addMonths, addYears, endOfMonth, endOfWeek, endOfYear, format, startOfDay, startOfMonth, startOfWeek, startOfYear, endOfDay } from "date-fns";

export type PeriodMode = "week" | "month" | "year" | "custom";
export type Range = { from: Date; to: Date };

/** Weeks run Monday to Sunday. */
export function rangeFor(mode: PeriodMode, anchor: Date, custom?: Range): Range {
  if (mode === "week") return { from: startOfWeek(anchor, { weekStartsOn: 1 }), to: endOfWeek(anchor, { weekStartsOn: 1 }) };
  if (mode === "month") return { from: startOfMonth(anchor), to: endOfMonth(anchor) };
  if (mode === "year") return { from: startOfYear(anchor), to: endOfYear(anchor) };
  const c = custom ?? { from: anchor, to: anchor };
  return { from: startOfDay(c.from), to: endOfDay(c.to) };
}

export function shift(mode: PeriodMode, anchor: Date, dir: 1 | -1): Date {
  if (mode === "week") return addDays(anchor, 7 * dir);
  if (mode === "month") return addMonths(anchor, dir);
  if (mode === "year") return addYears(anchor, dir);
  return anchor;
}

export function label(mode: PeriodMode, r: Range): string {
  if (mode === "week") return `${format(r.from, "MMM d")} – ${format(r.to, "MMM d")}`;
  if (mode === "month") return format(r.from, "MMMM yyyy");
  if (mode === "year") return format(r.from, "yyyy");
  return `${format(r.from, "MMM d, yyyy")} – ${format(r.to, "MMM d, yyyy")}`;
}

export const inRange = (iso: string, r: Range) => {
  const t = new Date(iso).getTime();
  return t >= r.from.getTime() && t <= r.to.getTime();
};

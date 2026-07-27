import type { DayOfWeek } from "@prisma/client";

const DAY_ABBREVIATIONS: Record<DayOfWeek, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun",
};

export function formatDaysOfWeek(days: DayOfWeek[]) {
  if (days.length === 7) return "Every day";
  return days.map((d) => DAY_ABBREVIATIONS[d]).join(", ");
}

export function formatRateType(rateType: string) {
  return rateType.charAt(0) + rateType.slice(1).toLowerCase();
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "PHP" }).format(amount);
}
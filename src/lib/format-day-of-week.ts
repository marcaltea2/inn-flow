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



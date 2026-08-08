export function formatDateRange(start: Date | null, end: Date | null) {
  if (!start && !end) return "Always";
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `From ${fmt(start)}`;
  return `Until ${fmt(end!)}`;
}
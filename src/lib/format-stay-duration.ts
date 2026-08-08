export function formatStayDuration(checkInDate: Date | string, checkOutDate: Date | string) {
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const ms = checkOut.getTime() - checkIn.getTime();

  if (ms <= 0) return "—";

  const hours = ms / 3_600_000;

  // Under 24h — treat as an Hourly/day-use stay, show hours.
  if (hours < 24) {
    const wholeHours = Math.round(hours);
    return `${wholeHours} ${wholeHours === 1 ? "hour" : "hours"}`;
  }

  // 24h+ — treat as Nightly, show nights (calendar-day difference, not raw
  // ms/86400000, so a checkout a few minutes past a 24h boundary doesn't
  // silently round up to an extra night).
  const inDay = new Date(checkIn); inDay.setHours(0, 0, 0, 0);
  const outDay = new Date(checkOut); outDay.setHours(0, 0, 0, 0);
  const nights = Math.round((outDay.getTime() - inDay.getTime()) / 86_400_000);

  return `${nights} ${nights === 1 ? "Night" : "Nights"}`;
}
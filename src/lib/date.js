const kolkataDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const kolkataDisplayFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Kolkata.
 */
export function getKolkataTodayIso(now = new Date()) {
  const parts = kolkataDateFormatter.formatToParts(now);
  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Formats a YYYY-MM-DD date string for display in Asia/Kolkata.
 */
export function formatKolkataDateLabel(isoDate) {
  if (!isoDate || typeof isoDate !== "string") {
    return "";
  }
  const parsed = new Date(`${isoDate}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return kolkataDisplayFormatter.format(parsed);
}

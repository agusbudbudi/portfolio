// Date helpers for the Insights cards. Dates are YYYY-MM-DD in WIB (UTC+7).
const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** "1 Feb 2027" for a YYYY-MM-DD (or ISO) date. */
export const dateLabel = (id: string) =>
  new Date(`${id.slice(0, 10)}T00:00:00+07:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

/** Whole WIB days from today until a YYYY-MM-DD date (0 = today, negative = passed). */
export function daysUntil(dateId: string, now = Date.now()): number {
  const today = new Date(now + WIB_OFFSET_MS).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${dateId.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

// Period helpers for ../data/experience.json ("Feb 2023 - August 2026", "August 2026 - Present").

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const parsePeriodDate = (part: string): { year: number; month: number } | null => {
  const trimmed = part.trim();
  if (/present/i.test(trimmed)) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  const match = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return null;
  const monthIndex = MONTHS.findIndex((m) => match[1].toLowerCase().startsWith(m));
  if (monthIndex === -1) return null;
  return { year: parseInt(match[2], 10), month: monthIndex };
};

/** "Feb 2023 - August 2026" -> "3 yrs 7 mos" (inclusive of both months). */
export const formatDuration = (period: string): string | null => {
  const [startPart, endPart] = period.split('-').map((p) => p.trim());
  const start = startPart && parsePeriodDate(startPart);
  const end = endPart && parsePeriodDate(endPart);
  if (!start || !end) return null;

  const totalMonths = Math.max(1, (end.year - start.year) * 12 + (end.month - start.month) + 1);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const yrs = `${years} yr${years === 1 ? '' : 's'}`;
  const mos = `${months} mo${months === 1 ? '' : 's'}`;
  if (years === 0) return mos;
  if (months === 0) return yrs;
  return `${yrs} ${mos}`;
};

/** "Feb 2023 - August 2026" -> "Feb 2023 – Aug 2026" (short months, en-dash). */
export const formatPeriod = (period: string): string =>
  period
    .split('-')
    .map((p) => p.trim().replace(/^([A-Za-z]{3})[a-z]*(?=\s\d{4})/, '$1').replace(/^Present$/i, 'now'))
    .join(' – ');

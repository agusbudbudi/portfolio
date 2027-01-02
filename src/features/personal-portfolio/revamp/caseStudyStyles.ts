// Label casing and shared surface classes for the case study pages (components/CaseStudyKit).

// Words that stay in capitals when a label is turned into sentence case.
const ACRONYMS = new Set([
  'QA', 'PRD', 'API', 'AI', 'CI', 'CD', 'UAT', 'PR', 'SLA', 'MVP', 'JSON', 'OTA', 'PWA', 'AC', 'TC', 'UI', 'UX', 'SEO',
  'WIB', 'QRIS', 'PDF', 'SQL', 'MCP', 'E2E', 'STLC', 'ADR', 'CSV', 'URL', 'ID', 'OG', 'PM', 'I',
]);
// 'MAY' is left out: as a plain word ('WHAT MAY BREAK') it is far more common than the month.
const MONTHS = new Set(['JAN', 'FEB', 'MAR', 'APR', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']);

/**
 * "02 WHERE THE MATH BREAKS" -> "02 Where the math breaks", "04 BUG REPORT · NOV 2026" ->
 * "04 Bug report · Nov 2026". Labels live in capitals in the data; the UI shows no
 * all-caps labels. Acronyms and month names keep their usual form.
 */
export function sentenceLabel(label: string): string {
  let capNext = true;
  return label
    .split(' ')
    .map((raw) => {
      if (raw === '·' || raw === '—' || raw === '/') {
        capNext = true;
        return raw;
      }
      if (/^[\d–-]+$/.test(raw)) return raw; // section numbers, years
      const core = raw.replace(/[^A-Za-z0-9]/g, '');
      const upper = core.toUpperCase();
      let word: string;
      if (upper === 'IOS') word = raw.replace(/ios/i, 'iOS');
      else if (ACRONYMS.has(upper)) word = raw;
      else if (MONTHS.has(upper)) word = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
      else {
        const lower = raw.toLowerCase();
        word = capNext ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
      }
      capNext = false;
      return word;
    })
    .join(' ');
}

// Shared surfaces (the same .pp-card as the rest of the portfolio).
export const CS_CARD = 'pp-card p-5 sm:p-6 flex flex-col gap-2';
export const CS_CARD_LABEL = 'text-[13px] font-medium text-[var(--pp-ink)]';
export const CS_TABLE_WRAP = 'pp-card overflow-x-auto';
export const CS_TH = 'text-left font-medium px-5 py-3.5 text-[13px] text-ld-steel border-b border-white/[0.08]';
export const CS_ROW_BORDER = 'border-b border-white/[0.06]';
export const CS_PRE = 'pp-card m-0 p-6 text-ld-slate font-ld-mono text-[13px] leading-[1.8] overflow-x-auto';


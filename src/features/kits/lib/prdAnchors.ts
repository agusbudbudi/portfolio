// Anchors answer-key items to PRD sections, so a gap can be shown as a comment
// beside the part of the PRD it is about. An item's `tag` ("US-01", "NFR",
// "Analytics", "Scope") matches a heading that contains it ("### US-01 — Input
// peserta", "## 3. Scope") or whose initials spell it ("Non-Functional
// Requirements" → NFR). Section level only: no sentence-level positions.

export interface PrdSection {
  /** Stable id for scrolling: `prd-<index>`. */
  id: string;
  /** Heading text without the #s; '' for the part before the first heading. */
  heading: string;
  level: number;
  /** The section's own markdown, heading line included. */
  markdown: string;
  /** Indexes of the answer-key items anchored here. */
  items: number[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** "Non-Functional Requirements" → "nfr" (numbering like "6." dropped). */
function initials(heading: string): string {
  return heading
    .replace(/^\d+(\.\d+)*\.?\s*/, '')
    .split(/[\s\-–—&/]+/)
    .filter((w) => /^[a-zA-Z]/.test(w))
    .map((w) => w[0].toLowerCase())
    .join('');
}

export function headingMatchesTag(heading: string, tag: string): boolean {
  const t = norm(tag);
  if (!t) return false;
  const h = norm(heading);
  if (h === t || h.startsWith(`${t} `) || h.includes(` ${t} `) || h.endsWith(` ${t}`)) return true;
  return t.length >= 2 && !t.includes(' ') && initials(heading) === t;
}

/** Splits markdown at `##`/`###`… headings (a lone `#` title stays in the intro). */
export function splitPrd(markdown: string): Omit<PrdSection, 'items'>[] {
  const out: Omit<PrdSection, 'items'>[] = [];
  let current: { heading: string; level: number; lines: string[] } = { heading: '', level: 0, lines: [] };
  let inFence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const m = !inFence ? /^(#{2,6})\s+(.*)$/.exec(line) : null;
    if (m) {
      if (current.lines.some((l) => l.trim())) out.push({ id: '', heading: current.heading, level: current.level, markdown: current.lines.join('\n').trim() });
      current = { heading: m[2].trim(), level: m[1].length, lines: [line] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.some((l) => l.trim())) out.push({ id: '', heading: current.heading, level: current.level, markdown: current.lines.join('\n').trim() });
  return out.map((s, i) => ({ ...s, id: `prd-${i}` }));
}

/**
 * The PRD in sections with each item placed on a section its `refs` (else its
 * tag) matches: the first ref that matches, on the last matching heading. `unplaced` = items with no tag or no matching heading.
 */
export function anchorItemsToPrd(markdown: string, items: { tag?: string; refs?: string[] }[]): { sections: PrdSection[]; unplaced: number[]; placed: number } {
  const sections: PrdSection[] = splitPrd(markdown).map((s) => ({ ...s, items: [] }));
  const unplaced: number[] = [];
  // The last matching heading wins, so an addendum (v1.1) placed after the PRD overrides the older section.
  const find = (tag: string) => [...sections].reverse().find((s) => s.heading && headingMatchesTag(s.heading, tag));
  items.forEach((item, i) => {
    const tags = item.refs?.length ? item.refs : item.tag ? [item.tag] : [];
    const target = tags.map(find).find(Boolean);
    if (target) target.items.push(i); else unplaced.push(i);
  });
  return { sections, unplaced, placed: items.length - unplaced.length };
}

// Column classes for the step cards (QA Course modules, QA Simulator phases)
// on the dashboard tabs. One column on phones and next to the thumbnail panel
// (md–lg); from sm / xl the columns follow the count so no row is left with
// an orphan: 3 → 3 columns, 2 or 4 → 2 (4 = 2×2; 4 across is too narrow
// beside the thumbnail). Static strings so Tailwind picks them up.
const BASE = 'grid grid-cols-1 md:grid-cols-1 gap-2.5';

export function stepGridClass(count: number): string {
  if (count % 3 === 0) return `${BASE} sm:grid-cols-3 xl:grid-cols-3`;
  if (count > 1) return `${BASE} sm:grid-cols-2 xl:grid-cols-2`;
  return BASE;
}

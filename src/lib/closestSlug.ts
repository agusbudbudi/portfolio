/** Edit distance (insert, delete, replace = 1 each). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

const normalize = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/**
 * The item a mistyped or outdated slug most likely meant (course, simulator project) ("junio-qa-ready"
 * → "junior-qa-ready"), or null when nothing is close. Close = a few typos
 * (at most a third of the slug), one slug containing the other
 * ("fintech" → "fintech-qa-ready"), or a start with one typo ("fintek").
 */
export function closestSlug<T extends { slug: string }>(slug: string, courses: T[]): T | null {
  const wanted = normalize(slug);
  if (!wanted) return null;
  let best: { course: T; score: number } | null = null;
  for (const course of courses) {
    const candidate = normalize(course.slug);
    const contains = wanted.length >= 4 && (candidate.includes(wanted) || wanted.includes(candidate));
    // A mistyped start of the slug ("fintek" → "fintech-qa-ready").
    const prefixTypo = wanted.length >= 5 && wanted.length < candidate.length && editDistance(wanted, candidate.slice(0, wanted.length)) <= 1;
    const distance = editDistance(wanted, candidate);
    const close = contains || prefixTypo || distance <= Math.max(2, Math.floor(Math.max(wanted.length, candidate.length) / 3));
    if (!close) continue;
    const score = contains || prefixTypo ? Math.min(distance, candidate.length - wanted.length + 1) : distance;
    if (!best || score < best.score) best = { course, score };
  }
  return best?.course ?? null;
}

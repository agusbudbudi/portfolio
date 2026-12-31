import { useEffect, useState } from 'react';
import type { QaLibraryArticleSummary } from '../../../types/qaLibrary';

export type ArticleMeta = Pick<QaLibraryArticleSummary, 'slug' | 'thumbnailUrl' | 'readingTimeMinutes' | 'excerpt'>;

// Thumbnail + reading time of the library articles a reference page links to:
// GET /api/qa-library?slugs=a,b (published only, course-only included, no view
// count bump, edge-cached ~60s). Titles stay static (articleLinks.ts) so the
// list renders at once and bots see it; this only adds the pictures.
const cache = new Map<string, ArticleMeta | null>();

export function useArticleMeta(slugs: string[]): Map<string, ArticleMeta | null> {
  const key = slugs.join(',');
  const [, setVersion] = useState(0);

  useEffect(() => {
    const missing = key ? key.split(',').filter((s) => !cache.has(s)) : [];
    if (!missing.length) return;
    let cancelled = false;
    fetch(`/api/qa-library?slugs=${encodeURIComponent(missing.join(','))}`)
      .then((res) => (res.ok ? res.json() : { articles: [] }))
      .then((data: { articles?: QaLibraryArticleSummary[] }) => {
        const found = new Map((data.articles ?? []).map((a) => [a.slug, a]));
        for (const s of missing) {
          const a = found.get(s);
          cache.set(s, a ? { slug: a.slug, thumbnailUrl: a.thumbnailUrl, readingTimeMinutes: a.readingTimeMinutes, excerpt: a.excerpt } : null);
        }
        if (!cancelled) setVersion((v) => v + 1);
      })
      // No /api (plain `npm run dev`) or offline: keep the icon fallback.
      .catch(() => {});
    return () => { cancelled = true; };
  }, [key]);

  return cache;
}

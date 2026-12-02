import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { LinkError, fetchPageMetadata, parsePublicUrl } from '../_lib/linkMetadata.js';

// Any authenticated user: given an article URL, fetches the page server-side
// (avoids browser CORS) and scrapes <head> meta tags for the Article preview
// card (title/description/thumbnail/source) in the portfolio admin and member editor.
const ARTICLE_METADATA_RATE_LIMIT = { maxAttempts: 20, windowMs: 60 * 60 * 1000 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const session = await resolveSession(req, res);
  if (!session) return;

  const allowed = await checkRateLimit(
    `article-metadata:${session.userId}`,
    ARTICLE_METADATA_RATE_LIMIT.maxAttempts,
    ARTICLE_METADATA_RATE_LIMIT.windowMs
  );
  if (!allowed) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  }

  const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const { url } = body as { url?: unknown };
  if (typeof url !== 'string' || !url.trim()) {
    return res.status(400).json({ error: 'invalid_url' });
  }

  try {
    parsePublicUrl(url);
  } catch {
    return res.status(400).json({ error: 'invalid_url', message: 'URL tidak valid atau tidak diizinkan.' });
  }

  try {
    const metadata = await fetchPageMetadata(url);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(metadata);
  } catch (err) {
    const code = err instanceof LinkError ? err.code : 'failed';
    if (code === 'blocked') return res.status(400).json({ error: 'invalid_url', message: 'URL tidak diizinkan.' });
    const message = code === 'timeout' ? 'Timeout saat mengambil URL.'
      : err instanceof LinkError && err.status ? `Gagal mengambil URL (HTTP ${err.status}).`
      : 'Gagal mengambil metadata dari URL.';
    return res.status(502).json({ error: 'fetch_failed', message });
  }
}

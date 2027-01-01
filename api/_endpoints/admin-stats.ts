import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession } from '../_lib/auth.js';
import { loadAdminActions, loadAdminStats } from '../_lib/adminStatsStore.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { ADMIN_STATS_RANGES, DEFAULT_ADMIN_STATS_RANGE, type AdminStatsRange } from '../../src/types/adminStats.js';

// Routes (admin only):
//   GET /api/admin-stats/actions                 → AdminActions ("Perlu tindakan", always fresh)
//   GET /api/admin-stats?range=7|30|90[&fresh=1] → AdminStats (snapshot, see adminStatsStore; fresh=1 recomputes)
// Header x-stats-cache: fresh | stale | miss | refresh (debugging).

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

function parseRange(value: unknown): AdminStatsRange | null {
  const raw = first(value);
  if (raw === undefined || raw === '') return DEFAULT_ADMIN_STATS_RANGE;
  const n = Number(raw);
  return (ADMIN_STATS_RANGES as readonly number[]).includes(n) ? (n as AdminStatsRange) : null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const path = Array.isArray(req.query.path) ? req.query.path : [];
  if (path.length > 1 || (path.length === 1 && path[0] !== 'actions')) return res.status(404).json({ error: 'not_found' });
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'private, no-store');

  try {
    if (path[0] === 'actions') return res.status(200).json(await loadAdminActions());

    const range = parseRange(req.query.range);
    if (!range) return res.status(400).json({ error: 'invalid_range', message: 'range harus 7, 30 atau 90.' });
    // A forced recompute reads whole tables: capped per admin, the snapshot answers otherwise.
    let fresh = first(req.query.fresh) === '1';
    if (fresh && !(await checkRateLimit(`admin-stats-fresh:${session.userId}`, 20, 10 * 60_000))) fresh = false;
    const { stats, cache } = await loadAdminStats(range, { fresh });
    res.setHeader('x-stats-cache', cache);
    return res.status(200).json(stats);
  } catch (err) {
    console.error('admin-stats handler failed', err);
    return res.status(500).json({ error: 'server_error', message: 'Gagal memuat statistik. Coba lagi.' });
  }
}

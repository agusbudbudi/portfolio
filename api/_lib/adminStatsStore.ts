// Data for the superadmin Insights page (admin /dashboard home).
//
// - loadAdminActions: a handful of COUNT queries in one batch, always fresh.
//   It is what the admin acts on, so the page shows it first.
// - loadAdminStats: reads the tables it needs whole (small: hundreds to a few
//   thousand rows) and hands them to buildAdminStats (src/lib/adminStats.ts),
//   where every number is computed by tested code. The result is kept as a
//   snapshot in config_documents (`admin-stats:<range>`): a fresh snapshot is
//   returned as is, a stale one is returned at once and recomputed in the
//   background, so the page never waits for the heavy read unless there is no
//   snapshot yet or the admin asks for a refresh.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { waitUntil } from '@vercel/functions';
import { getClient, migrate } from './turso.js';
import { loadSimulatorProjects } from './simulatorProjects.js';
import { syncMirroredOrders } from './orderStore.js';
import { buildAdminStats, type AdminStatsInput } from '../../src/lib/adminStats.js';
import type { AdminActions, AdminStats, AdminStatsRange } from '../../src/types/adminStats.js';
import type { ProjectProgress } from '../../src/types/qaSimulator.js';
import type { QaCourseModule } from '../../src/types/qaCourse.js';

/** A snapshot younger than this is served as is. */
export const STATS_FRESH_MS = 10 * 60 * 1000;
/** An older snapshot is still served (then recomputed) up to this age. */
const STATS_MAX_STALE_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const strOrNull = (v: unknown) => (typeof v === 'string' && v ? v : null);
const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'bigint' ? Number(v) : v == null ? null : Number(v));

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/** YYYY-MM-DD today in WIB. */
const wibToday = (now: number) => new Date(now + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

// ── Perlu tindakan ──────────────────────────────────────────────────────────

export async function loadAdminActions(now = Date.now()): Promise<AdminActions> {
  await migrate();
  const nowIso = new Date(now).toISOString();
  const dayAgo = new Date(now - DAY_MS).toISOString();
  const rs = await getClient().batch(
    [
      // Digital orders only: review and booking orders are mirrors, counted from their own tables.
      { sql: "SELECT COUNT(*) AS n FROM orders WHERE status = 'payment_submitted' AND fulfillment = 'digital_delivery'", args: [] },
      { sql: "SELECT COUNT(*) AS n FROM portfolio_reviews WHERE status = 'payment_submitted'", args: [] },
      {
        sql: "SELECT COUNT(*) AS n FROM portfolio_reviews WHERE status IN ('submitted','in_review','revision_submitted') AND sla_due_at IS NOT NULL AND sla_due_at < ?",
        args: [nowIso],
      },
      // Paid online but never granted (cancelled meanwhile, or a newer request blocked it): refund by hand.
      { sql: "SELECT COUNT(*) AS n FROM payments WHERE provider <> 'manual_transfer' AND status = 'paid' AND fulfilled_at IS NULL", args: [] },
      // Pre-orders wait for their product's delivery date (the kit page is locked until then): not a task yet.
      {
        sql: `SELECT COUNT(*) AS n FROM orders o LEFT JOIN products p ON p.id = o.product_id
              WHERE o.status = 'paid' AND o.fulfillment = 'digital_delivery' AND (p.delivery_date IS NULL OR p.delivery_date <= ?)`,
        args: [wibToday(now)],
      },
      { sql: "SELECT COUNT(*) AS n FROM bookings WHERE status = 'booked' AND created_at < ?", args: [dayAgo] },
      { sql: "SELECT COUNT(*) AS n FROM mentors WHERE verification_status = 'pending'", args: [] },
      { sql: "SELECT COUNT(*) AS n FROM bookings WHERE date = ? AND status <> 'canceled'", args: [wibToday(now)] },
    ],
    'read'
  );
  const n = (i: number) => num(rs[i].rows[0]?.n) ?? 0;
  return {
    generatedAt: nowIso,
    counts: {
      orderProofs: n(0),
      reviewProofs: n(1),
      reviewsOverdue: n(2),
      refunds: n(3),
      ordersToDeliver: n(4),
      staleBookings: n(5),
      pendingMentors: n(6),
    },
    todaySessions: n(7),
  };
}

// ── Heavy stats ─────────────────────────────────────────────────────────────

const SIMULATOR_INDEX = path.join(process.cwd(), 'public', 'qa-simulator', 'config', 'index.json');

async function simulatorProjectIds(): Promise<string[]> {
  try {
    const index = JSON.parse(await readFile(SIMULATOR_INDEX, 'utf8')) as { projects?: { id?: string }[] };
    return (index.projects ?? []).map((p) => p.id).filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

async function computeAdminStats(range: AdminStatsRange): Promise<AdminStats> {
  await migrate();
  // Review and plan-booking orders are mirrors: bring them up to date so revenue counts them.
  await syncMirroredOrders().catch((err) => console.error('admin-stats: order mirror sync failed', err));
  const [tables, indexIds] = await Promise.all([
    getClient().batch(
      [
        'SELECT id, roles, created_at FROM users',
        'SELECT user_id, course_id, article_id, completed_at FROM qa_course_progress',
        'SELECT user_id, project_id, data, updated_at, share_id FROM qa_simulator_progress',
        'SELECT user_id, kind, program_id, issued_at, revoked_at FROM certificates',
        'SELECT owner_id, status, created_at FROM portfolios',
        "SELECT user_id, product_id, json_extract(snapshot, '$.productName') AS product_name, offer, amount, status, created_at, paid_at FROM orders",
        "SELECT submitted_at, reviewed_at FROM payments WHERE provider = 'manual_transfer' AND submitted_at IS NOT NULL AND reviewed_at IS NOT NULL AND status IN ('paid','refunded')",
        'SELECT status, submitted_at, reviewed_at, closed_at, rating, payment_submitted_at, payment_reviewed_at, payment_method FROM portfolio_reviews',
        'SELECT context_type, context_id, status, rating FROM feedback_responses',
        'SELECT id, slug, title, status, modules FROM qa_courses',
        'SELECT id, title FROM qa_library_articles',
        'SELECT id, name, offer, status, preorder_until, delivery_date FROM products',
      ],
      'read'
    ),
    simulatorProjectIds(),
  ]);
  const [users, courseProgress, simulatorProgress, certificates, portfolios, orders, payments, reviews, feedback, courses, articles, products] =
    tables.map((t) => t.rows);

  const projectIds = new Set([...indexIds, ...simulatorProgress.map((r) => str(r.project_id))]);
  const projects = await loadSimulatorProjects([...projectIds]);

  // A review paid by manual transfer: proof uploaded → admin confirmed.
  const reviewConfirmations = reviews
    .filter((r) => r.payment_submitted_at && r.payment_reviewed_at && parseJson<{ kind?: string }>(r.payment_method, {}).kind !== 'online')
    .filter((r) => !['payment_submitted', 'payment_rejected', 'awaiting_payment'].includes(str(r.status)))
    .map((r) => ({ submittedAt: str(r.payment_submitted_at), confirmedAt: str(r.payment_reviewed_at) }));

  const input: AdminStatsInput = {
    users: users.map((r) => ({ id: str(r.id), roles: parseJson<string[]>(r.roles, []), createdAt: str(r.created_at) })),
    courseProgress: courseProgress.map((r) => ({
      userId: str(r.user_id), courseId: str(r.course_id), articleId: str(r.article_id), completedAt: str(r.completed_at),
    })),
    simulatorProgress: simulatorProgress.map((r) => ({
      userId: str(r.user_id),
      projectId: str(r.project_id),
      data: parseJson<ProjectProgress>(r.data, { assignments: {}, updatedAt: '' } as unknown as ProjectProgress),
      updatedAt: str(r.updated_at),
      shareId: strOrNull(r.share_id),
    })),
    certificates: certificates.map((r) => ({
      userId: str(r.user_id), kind: str(r.kind), programId: str(r.program_id), issuedAt: str(r.issued_at), revokedAt: strOrNull(r.revoked_at),
    })),
    portfolios: portfolios.map((r) => ({ ownerId: strOrNull(r.owner_id), status: str(r.status), createdAt: str(r.created_at) })),
    orders: orders.map((r) => ({
      userId: str(r.user_id),
      productId: str(r.product_id),
      productName: str(r.product_name) || str(r.product_id),
      offer: str(r.offer),
      amount: num(r.amount) ?? 0,
      status: str(r.status),
      createdAt: str(r.created_at),
      paidAt: strOrNull(r.paid_at),
    })),
    products: products.map((r) => ({
      id: str(r.id),
      name: str(r.name),
      offer: str(r.offer),
      status: str(r.status),
      preorderUntil: strOrNull(r.preorder_until),
      deliveryDate: strOrNull(r.delivery_date),
    })),
    confirmations: [
      ...payments.map((r) => ({ submittedAt: str(r.submitted_at), confirmedAt: str(r.reviewed_at) })),
      ...reviewConfirmations,
    ],
    reviews: reviews.map((r) => ({
      status: str(r.status),
      submittedAt: strOrNull(r.submitted_at),
      reviewedAt: strOrNull(r.reviewed_at),
      closedAt: strOrNull(r.closed_at),
      rating: num(r.rating),
    })),
    feedback: feedback.map((r) => ({
      contextType: str(r.context_type), contextId: str(r.context_id), status: str(r.status), rating: num(r.rating),
    })),
    courses: courses.map((r) => ({
      id: str(r.id), slug: str(r.slug), title: str(r.title), status: str(r.status), modules: parseJson<QaCourseModule[]>(r.modules, []),
    })),
    articleTitles: Object.fromEntries(articles.map((r) => [str(r.id), str(r.title)])),
    projects,
  };

  return buildAdminStats(input, range);
}

// Bump when AdminStats changes shape: older snapshots are then ignored (recomputed).
const SNAPSHOT_VERSION = 2;
const snapshotKey = (range: AdminStatsRange) => `admin-stats:v${SNAPSHOT_VERSION}:${range}`;

async function readSnapshot(range: AdminStatsRange): Promise<AdminStats | null> {
  await migrate();
  const { rows: [row] } = await getClient().execute({ sql: 'SELECT data FROM config_documents WHERE key = ?', args: [snapshotKey(range)] });
  const stats = row ? parseJson<AdminStats | null>(row.data, null) : null;
  return stats && stats.range === range && typeof stats.generatedAt === 'string' ? stats : null;
}

async function writeSnapshot(stats: AdminStats): Promise<void> {
  await getClient().execute({
    sql: `INSERT INTO config_documents (key, data, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    args: [snapshotKey(stats.range), JSON.stringify(stats), stats.generatedAt],
  });
}

// One recompute per range per instance at a time.
const computing = new Map<AdminStatsRange, Promise<AdminStats>>();

function recompute(range: AdminStatsRange): Promise<AdminStats> {
  let pending = computing.get(range);
  if (!pending) {
    pending = computeAdminStats(range)
      .then(async (stats) => {
        await writeSnapshot(stats).catch((err) => console.error('admin-stats: snapshot write failed', err));
        return stats;
      })
      .finally(() => computing.delete(range));
    computing.set(range, pending);
  }
  return pending;
}

/** Runs after the response on Vercel; awaited elsewhere (local dev, tests). */
function inBackground(task: Promise<unknown>): void {
  const safe = task.catch((err) => console.error('admin-stats: background recompute failed', err));
  if (process.env.VERCEL === '1') waitUntil(safe);
}

export async function loadAdminStats(
  range: AdminStatsRange,
  opts: { fresh?: boolean; now?: number } = {}
): Promise<{ stats: AdminStats; cache: 'fresh' | 'stale' | 'miss' | 'refresh' }> {
  const now = opts.now ?? Date.now();
  if (opts.fresh) return { stats: await recompute(range), cache: 'refresh' };

  const snapshot = await readSnapshot(range).catch(() => null);
  const age = snapshot ? now - Date.parse(snapshot.generatedAt) : Infinity;
  if (snapshot && age < STATS_FRESH_MS) return { stats: snapshot, cache: 'fresh' };
  if (snapshot && age < STATS_MAX_STALE_MS) {
    inBackground(recompute(range));
    return { stats: snapshot, cache: 'stale' };
  }
  return { stats: await recompute(range), cache: 'miss' };
}

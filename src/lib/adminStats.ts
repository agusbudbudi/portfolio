// Pure aggregation for the superadmin Insights page (GET /api/admin-stats).
// The API loads raw rows (api/_lib/adminStatsStore.ts) and hands them here,
// so every number on the page is computed by testable code. Runtime imports
// keep the `.js` extension: the API (Node ESM) loads this file too.
import { isPhaseComplete, isPortfolioReady } from '../features/qa-simulator/lib/progress.js';
import { isLessonItem } from '../types/qaCourse.js';
import type { QaCourseLessonItem, QaCourseModule } from '../types/qaCourse.js';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator.js';
import type {
  AdminCourseStats, AdminFunnelRow, AdminKitStats, AdminFunnelStep, AdminSalesProduct, AdminSimulatorStats, AdminStats, AdminStatsDay,
  AdminStatsRange,
} from '../types/adminStats.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
/** WIB = UTC+7, no daylight saving. */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const STAFF_ROLES = ['admin', 'mentor'];
/** Order statuses that mean the money arrived (refunded orders are left out of revenue). */
export const PAID_ORDER_STATUSES = ['paid', 'fulfilled'];
/** A percent change on fewer previous cases than this is noise; the UI shows counts only. */
export const MIN_BASE_FOR_DELTA = 5;

// ── Raw input (one array per table, as the store reads it) ──────────────────

export interface RawUser { id: string; roles: string[]; createdAt: string }
export interface RawCourseProgress { userId: string; courseId: string; articleId: string; completedAt: string }
export interface RawSimulatorProgress { userId: string; projectId: string; data: ProjectProgress; updatedAt: string; shareId: string | null }
export interface RawCertificate { userId: string; kind: string; programId: string; issuedAt: string; revokedAt: string | null }
export interface RawPortfolio { ownerId: string | null; status: string; createdAt: string }
export interface RawOrder {
  userId: string; productId: string; productName: string; offer: string;
  amount: number; status: string; createdAt: string; paidAt: string | null;
}
/** A manual transfer checked by an admin: proof uploaded → confirmed. */
export interface RawConfirmation { submittedAt: string; confirmedAt: string }
export interface RawReview {
  status: string; submittedAt: string | null; reviewedAt: string | null; closedAt: string | null; rating: number | null;
}
export interface RawFeedback { contextType: string; contextId: string; status: string; rating: number | null }
export interface RawProduct { id: string; name: string; offer: string; status: string; preorderUntil: string | null; deliveryDate: string | null }
export interface RawCourse { id: string; slug: string; title: string; status: string; modules: QaCourseModule[] }

export interface AdminStatsInput {
  users: RawUser[];
  courseProgress: RawCourseProgress[];
  simulatorProgress: RawSimulatorProgress[];
  certificates: RawCertificate[];
  portfolios: RawPortfolio[];
  orders: RawOrder[];
  products: RawProduct[];
  confirmations: RawConfirmation[];
  reviews: RawReview[];
  feedback: RawFeedback[];
  courses: RawCourse[];
  /** Article id → title, for lesson names. */
  articleTitles: Record<string, string>;
  /** Simulator content by project id (static JSON). */
  projects: Record<string, SimulatorProject>;
}

// ── Small helpers ───────────────────────────────────────────────────────────

/** YYYY-MM-DD of an instant in WIB. */
export function wibDateId(at: string | number | Date): string {
  const ms = typeof at === 'number' ? at : at instanceof Date ? at.getTime() : Date.parse(at);
  return new Date(ms + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Signed percent change, or null when it would mislead: nothing to compare
 * with, or a previous period too small for a percent to mean anything.
 */
export function percentDelta(current: number, previous: number, minBase = MIN_BASE_FOR_DELTA): number | null {
  if (previous <= 0 || previous < minBase) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const avg = (xs: number[]) => (xs.length ? round1(xs.reduce((s, x) => s + x, 0) / xs.length) : null);

export const isStaff = (roles: string[]) => roles.some((r) => STAFF_ROLES.includes(r));

export interface StatsWindow {
  /** Start of the selected period (inclusive), ms. */
  from: number;
  /** Start of the previous period (inclusive), ms. */
  prevFrom: number;
  now: number;
  /** WIB date ids of the selected period, oldest first, today last. */
  days: string[];
}

/** Last `range` WIB days, today included; the previous period is the `range` days before. */
export function statsWindow(range: number, now: number): StatsWindow {
  const today = wibDateId(now);
  const todayStart = Date.parse(`${today}T00:00:00.000Z`) - WIB_OFFSET_MS;
  const from = todayStart - (range - 1) * DAY_MS;
  const days = Array.from({ length: range }, (_, i) => wibDateId(from + i * DAY_MS));
  return { from, prevFrom: from - range * DAY_MS, now, days };
}

type Bucket = 'current' | 'previous' | null;
function bucketOf(at: string | null, w: StatsWindow): Bucket {
  if (!at) return null;
  const t = Date.parse(at);
  if (!Number.isFinite(t) || t > w.now) return null;
  if (t >= w.from) return 'current';
  if (t >= w.prevFrom) return 'previous';
  return null;
}

const hoursBetween = (from: string | null, to: string | null): number | null => {
  const a = from ? Date.parse(from) : NaN;
  const b = to ? Date.parse(to) : NaN;
  return Number.isFinite(a) && Number.isFinite(b) && b >= a ? (b - a) / HOUR_MS : null;
};

const hasAssignments = (p: ProjectProgress | undefined) => !!p && Object.keys(p.assignments ?? {}).length > 0;
const hasSubmitted = (p: ProjectProgress | undefined) =>
  !!p && Object.values(p.assignments ?? {}).some((a) => a?.status === 'submitted');

export const FUNNEL_LABEL: Record<AdminFunnelStep, string> = {
  signup: 'Signup',
  started: 'Mulai belajar',
  graduated: 'Lulus (sertifikat)',
  ordered: 'Membuat pesanan',
  paid: 'Membayar',
};

/**
 * Step pair that loses the most users. Ranked by users lost, not by percent:
 * 1 → 0 is a 100% drop but says less than 25 → 1.
 */
export function biggestDrop(
  rows: AdminFunnelRow[]
): { from: AdminFunnelStep; to: AdminFunnelStep; lost: number; percent: number } | null {
  let best: { from: AdminFunnelStep; to: AdminFunnelStep; lost: number; percent: number } | null = null;
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1].count;
    const lost = prev - rows[i].count;
    if (lost <= 0 || (best && lost <= best.lost)) continue;
    best = { from: rows[i - 1].step, to: rows[i].step, lost, percent: Math.round((lost / prev) * 100) };
  }
  return best;
}

// ── Course lessons ──────────────────────────────────────────────────────────

function lessonItems(modules: QaCourseModule[]): QaCourseLessonItem[] {
  return modules.flatMap((m) => m.items ?? []).filter(isLessonItem);
}

function lessonTitle(item: QaCourseLessonItem, input: AdminStatsInput): string {
  if (item.kind === 'article') return input.articleTitles[item.articleId] ?? 'Artikel';
  const project = input.projects[item.projectId];
  const phase = project?.phases.find((p) => p.id === item.phaseId);
  return project ? `Misi ${project.product}${phase ? `: ${phase.title}` : ''}` : 'Misi simulator';
}

export function courseStats(input: AdminStatsInput): AdminCourseStats[] {
  const doneByCourse = new Map<string, Map<string, Set<string>>>(); // course → user → articles
  for (const row of input.courseProgress) {
    let users = doneByCourse.get(row.courseId);
    if (!users) doneByCourse.set(row.courseId, (users = new Map()));
    let articles = users.get(row.userId);
    if (!articles) users.set(row.userId, (articles = new Set()));
    articles.add(row.articleId);
  }
  const simByUser = new Map<string, ProjectProgress>();
  for (const row of input.simulatorProgress) simByUser.set(`${row.userId}:${row.projectId}`, row.data);
  const ratingsByCourse = new Map<string, number[]>();
  for (const f of input.feedback) {
    if (f.contextType !== 'course' || f.status !== 'submitted' || typeof f.rating !== 'number' || f.rating < 1 || f.rating > 5) continue;
    ratingsByCourse.set(f.contextId, [...(ratingsByCourse.get(f.contextId) ?? []), f.rating]);
  }

  return input.courses
    .filter((c) => c.status === 'published')
    .map((course) => {
      const users = doneByCourse.get(course.id) ?? new Map<string, Set<string>>();
      const graduates = input.certificates.filter(
        (c) => c.kind === 'course' && c.programId === course.id && !c.revokedAt
      ).length;

      const lessons = lessonItems(course.modules);
      const reached = lessons.map((item) => {
        let count = 0;
        for (const [userId, articles] of users) {
          if (item.kind === 'article') {
            if (articles.has(item.articleId)) count++;
          } else {
            const progress = simByUser.get(`${userId}:${item.projectId}`);
            const phase = input.projects[item.projectId]?.phases.find((p) => p.id === item.phaseId);
            if (progress && phase && isPhaseComplete(phase, progress)) count++;
          }
        }
        return count;
      });

      let dropOff: AdminCourseStats['dropOff'] = null;
      for (let i = 1; i < lessons.length; i++) {
        const lost = reached[i - 1] - reached[i];
        if (lost > 0 && (!dropOff || lost > dropOff.lost)) {
          dropOff = { position: i + 1, title: lessonTitle(lessons[i], input), lost };
        }
      }
      return {
        id: course.id, slug: course.slug, title: course.title, learners: users.size, graduates,
        rating: avg(ratingsByCourse.get(course.id) ?? []), dropOff,
      };
    })
    .sort((a, b) => b.learners - a.learners);
}

export function simulatorStats(input: AdminStatsInput): AdminSimulatorStats[] {
  const byProject = new Map<string, RawSimulatorProgress[]>();
  for (const row of input.simulatorProgress) {
    const list = byProject.get(row.projectId) ?? [];
    list.push(row);
    byProject.set(row.projectId, list);
  }
  const ids = new Set([...Object.keys(input.projects), ...byProject.keys()]);
  return [...ids]
    .map((id) => {
      const rows = byProject.get(id) ?? [];
      const project = input.projects[id];
      return {
        id,
        name: project?.product ?? id,
        started: rows.filter((r) => hasAssignments(r.data)).length,
        submitted: rows.filter((r) => hasSubmitted(r.data)).length,
        finished: project ? rows.filter((r) => hasSubmitted(r.data) && isPortfolioReady(project, r.data)).length : 0,
        public: rows.filter((r) => r.shareId).length,
      };
    })
    .sort((a, b) => b.started - a.started);
}

// ── Whole page ──────────────────────────────────────────────────────────────

export function buildAdminStats(input: AdminStatsInput, range: AdminStatsRange, now = Date.now()): AdminStats {
  const w = statsWindow(range, now);
  const daySet = new Set(w.days);
  const learners = input.users.filter((u) => !isStaff(u.roles));
  const learnerIds = new Set(learners.map((u) => u.id));

  const daily = new Map<string, AdminStatsDay>(w.days.map((date) => [date, { date, signups: 0, activeLearners: 0 }]));
  const activeByDay = new Map<string, Set<string>>();

  // Users
  const newUsers = { current: 0, previous: 0 };
  for (const u of learners) {
    const b = bucketOf(u.createdAt, w);
    if (b) newUsers[b]++;
    if (b === 'current') {
      const day = daily.get(wibDateId(u.createdAt));
      if (day) day.signups++;
    }
  }

  // Active learners: a lesson done or simulator progress saved in the period.
  const active = { current: new Set<string>(), previous: new Set<string>() };
  const markActive = (userId: string, at: string) => {
    if (!learnerIds.has(userId)) return;
    const b = bucketOf(at, w);
    if (!b) return;
    active[b].add(userId);
    if (b !== 'current') return;
    const id = wibDateId(at);
    if (!daySet.has(id)) return;
    let set = activeByDay.get(id);
    if (!set) activeByDay.set(id, (set = new Set()));
    set.add(userId);
  };
  input.courseProgress.forEach((r) => markActive(r.userId, r.completedAt));
  input.simulatorProgress.forEach((r) => markActive(r.userId, r.updatedAt));
  for (const [date, set] of activeByDay) {
    const day = daily.get(date);
    if (day) day.activeLearners = set.size;
  }

  // Certificates
  const graduates = { current: 0, previous: 0, course: 0, simulator: 0 };
  for (const c of input.certificates) {
    if (c.revokedAt) continue;
    const b = bucketOf(c.issuedAt, w);
    if (!b) continue;
    graduates[b]++;
    if (b === 'current') {
      if (c.kind === 'course') graduates.course++;
      else graduates.simulator++;
    }
  }

  // Sales
  const revenue = { current: 0, previous: 0 };
  const paidOrders = { current: 0, previous: 0 };
  const products = new Map<string, AdminSalesProduct>();
  const productRow = (o: RawOrder) => {
    let row = products.get(o.productId);
    if (!row) products.set(o.productId, (row = { productId: o.productId, name: o.productName, offer: o.offer, paid: 0, revenue: 0, waiting: 0 }));
    return row;
  };
  let created = 0;
  let createdPaid = 0;
  for (const o of input.orders) {
    const isPaid = PAID_ORDER_STATUSES.includes(o.status);
    if (o.status === 'payment_submitted') productRow(o).waiting++;
    if (bucketOf(o.createdAt, w) === 'current') {
      created++;
      if (isPaid) createdPaid++;
    }
    if (!isPaid) continue;
    const b = bucketOf(o.paidAt, w);
    if (!b) continue;
    revenue[b] += o.amount;
    paidOrders[b]++;
    if (b === 'current') {
      const row = productRow(o);
      row.paid++;
      row.revenue += o.amount;
    }
  }
  const confirmHours = input.confirmations
    .filter((c) => bucketOf(c.confirmedAt, w) === 'current')
    .map((c) => hoursBetween(c.submittedAt, c.confirmedAt))
    .filter((h): h is number => h !== null);
  const medianConfirm = median(confirmHours);

  // Kits on sale: pre-order progress, all time.
  const kits: AdminKitStats[] = input.products
    .filter((p) => p.offer === 'kit' && p.status === 'active')
    .map((p) => {
      const rows = input.orders.filter((o) => o.productId === p.id);
      const paidRows = rows.filter((o) => PAID_ORDER_STATUSES.includes(o.status));
      return {
        productId: p.id,
        name: p.name,
        deliveryDate: p.deliveryDate,
        preorderUntil: p.preorderUntil,
        paid: paidRows.length,
        revenue: paidRows.reduce((sum, o) => sum + o.amount, 0),
        waiting: rows.filter((o) => o.status === 'payment_submitted').length,
        unpaid: rows.filter((o) => o.status === 'awaiting_payment' || o.status === 'payment_rejected').length,
        lost: rows.filter((o) => o.status === 'expired' || o.status === 'cancelled').length,
      };
    });

  // Portfolio Review
  const reviewHours: number[] = [];
  let sent = 0;
  const closedRatings: number[] = [];
  const open = { waitingPayment: 0, inReview: 0, revision: 0 };
  for (const r of input.reviews) {
    if (r.status === 'payment_submitted') open.waitingPayment++;
    else if (r.status === 'submitted' || r.status === 'in_review') open.inReview++;
    else if (r.status === 'revision_submitted') open.revision++;
    if (bucketOf(r.reviewedAt, w) === 'current') {
      sent++;
      const h = hoursBetween(r.submittedAt, r.reviewedAt);
      if (h !== null) reviewHours.push(h);
    }
    if (bucketOf(r.closedAt, w) === 'current' && typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5) {
      closedRatings.push(r.rating);
    }
  }
  const medianReview = median(reviewHours);

  // Portfolios
  const published = input.portfolios.filter((p) => p.status === 'published');

  // Funnel: learners who signed up in the period; each step = reached it, any time.
  const cohort = learners.filter((u) => bucketOf(u.createdAt, w) === 'current');
  const started = new Set<string>([
    ...input.courseProgress.map((r) => r.userId),
    ...input.simulatorProgress.filter((r) => hasAssignments(r.data)).map((r) => r.userId),
  ]);
  const certified = new Set(input.certificates.filter((c) => !c.revokedAt).map((c) => c.userId));
  const ordered = new Set(input.orders.map((o) => o.userId));
  const paid = new Set(input.orders.filter((o) => PAID_ORDER_STATUSES.includes(o.status) || o.status === 'refunded').map((o) => o.userId));
  const countIn = (set: Set<string>) => cohort.filter((u) => set.has(u.id)).length;
  // Warm leads: same rule as the email segment `graduated_no_order` (api/_lib/emailSegments.ts).
  const graduatedNoOrder = learners.filter((u) => certified.has(u.id) && !ordered.has(u.id)).length;
  const funnel: AdminFunnelRow[] = [
    { step: 'signup', count: cohort.length },
    { step: 'started', count: countIn(started) },
    { step: 'graduated', count: countIn(certified) },
    { step: 'ordered', count: countIn(ordered) },
    { step: 'paid', count: countIn(paid) },
  ];

  return {
    range,
    generatedAt: new Date(now).toISOString(),
    kpis: {
      newUsers,
      activeLearners: { current: active.current.size, previous: active.previous.size },
      graduates,
      revenue,
      paidOrders,
      portfolios: {
        published: published.length,
        newPublished: published.filter((p) => bucketOf(p.createdAt, w) === 'current').length,
      },
    },
    daily: w.days.map((d) => daily.get(d) as AdminStatsDay),
    funnel,
    sales: {
      created,
      createdPaid,
      byProduct: [...products.values()]
        .filter((p) => p.paid > 0 || p.waiting > 0)
        .sort((a, b) => b.revenue - a.revenue || b.waiting - a.waiting),
      medianHoursToConfirm: medianConfirm === null ? null : round1(medianConfirm),
    },
    kits,
    leads: { graduatedNoOrder },
    reviews: {
      open,
      sent,
      medianHoursToReview: medianReview === null ? null : round1(medianReview),
      rating: avg(closedRatings),
    },
    courses: courseStats(input),
    simulator: simulatorStats(input),
  };
}

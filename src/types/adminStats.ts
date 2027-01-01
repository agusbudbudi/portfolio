// Superadmin Insights (admin /dashboard home). Shared by the API
// (api/_lib/adminStatsStore.ts) and the admin UI; keep it free of
// browser-only imports.
//
// Two responses so the page paints fast:
//   GET /api/admin-stats/actions  → AdminActions (cheap counts, always fresh)
//   GET /api/admin-stats?range=   → AdminStats (heavy, snapshot cached server-side)

export const ADMIN_STATS_RANGES = [7, 30, 90] as const;
export type AdminStatsRange = (typeof ADMIN_STATS_RANGES)[number];
export const DEFAULT_ADMIN_STATS_RANGE: AdminStatsRange = 30;

/** Value in the selected period and in the same-length period before it. */
export interface PeriodValue {
  current: number;
  previous: number;
}

// ── Perlu tindakan ──────────────────────────────────────────────────────────

export type AdminActionKey =
  | 'orderProofs'
  | 'reviewProofs'
  | 'reviewsOverdue'
  | 'refunds'
  | 'ordersToDeliver'
  | 'staleBookings'
  | 'pendingMentors';

export interface AdminActions {
  generatedAt: string;
  counts: Record<AdminActionKey, number>;
  /** Non-canceled mentoring sessions scheduled today (WIB); info, not a task. */
  todaySessions: number;
}

// ── Heavy stats ─────────────────────────────────────────────────────────────

export interface AdminStatsKpis {
  /** Learner accounts created (staff left out). */
  newUsers: PeriodValue;
  /** Learners with a lesson done or simulator progress saved. */
  activeLearners: PeriodValue;
  /** Certificates issued, revoked ones left out. */
  graduates: PeriodValue & { course: number; simulator: number };
  /** Rupiah from orders paid in the period (refunded ones left out). */
  revenue: PeriodValue;
  /** Orders paid in the period. */
  paidOrders: PeriodValue;
  /** Portfolios published now, and how many of them were created in the period. */
  portfolios: { published: number; newPublished: number };
}

export interface AdminStatsDay {
  /** YYYY-MM-DD, WIB. */
  date: string;
  signups: number;
  activeLearners: number;
}

export type AdminFunnelStep = 'signup' | 'started' | 'graduated' | 'ordered' | 'paid';

export interface AdminFunnelRow {
  step: AdminFunnelStep;
  count: number;
}

export interface AdminSalesProduct {
  productId: string;
  name: string;
  offer: string;
  /** Orders paid in the period. */
  paid: number;
  revenue: number;
  /** Orders with a proof waiting for the admin (any time). */
  waiting: number;
}

export interface AdminSales {
  /** Orders created in the period, any status. */
  created: number;
  /** Of those, how many are paid now. */
  createdPaid: number;
  byProduct: AdminSalesProduct[];
  /** Median hours from proof upload to admin confirmation, manual transfers in the period; null = none. */
  medianHoursToConfirm: number | null;
}

export interface AdminReviewStats {
  /** Requests by status now (open pipeline only). */
  open: { waitingPayment: number; inReview: number; revision: number };
  /** Reviews sent to the learner in the period. */
  sent: number;
  /** Median hours from payment confirmed to review sent, for reviews sent in the period; null = none. */
  medianHoursToReview: number | null;
  /** Average learner rating of reviews closed in the period; null = none rated. */
  rating: number | null;
}

/** A kit product on sale (pre-order or open), all time. */
export interface AdminKitStats {
  productId: string;
  name: string;
  /** YYYY-MM-DD the kit opens to buyers (products.delivery_date); null = not set. */
  deliveryDate: string | null;
  /** Pre-order ends (products.preorder_until); null = no pre-order. */
  preorderUntil: string | null;
  /** Orders paid (all time). */
  paid: number;
  revenue: number;
  /** Proofs waiting for the admin. */
  waiting: number;
  /** Orders made but not paid yet (still within the payment window). */
  unpaid: number;
  /** Orders that expired or were cancelled before paying. */
  lost: number;
}

export interface AdminCourseStats {
  id: string;
  slug: string;
  title: string;
  /** Accounts with at least one lesson marked done (all time). */
  learners: number;
  /** Course certificates issued (all time, not revoked). */
  graduates: number;
  /** Average rating of submitted feedback on this course; null = none. */
  rating: number | null;
  /** Lesson where the most learners stop: fewest reach it compared to the lesson before. */
  dropOff: { position: number; title: string; lost: number } | null;
}

export interface AdminSimulatorStats {
  id: string;
  name: string;
  /** Learners with any saved assignment. */
  started: number;
  /** Learners with at least one submitted assignment. */
  submitted: number;
  /** Learners whose every phase is done. */
  finished: number;
  /** Simulator portfolios with an active public link. */
  public: number;
}

export interface AdminStats {
  range: AdminStatsRange;
  /** When the numbers were computed (the snapshot may be a few minutes old). */
  generatedAt: string;
  kpis: AdminStatsKpis;
  daily: AdminStatsDay[];
  funnel: AdminFunnelRow[];
  sales: AdminSales;
  /** Active kit products with their pre-order progress. */
  kits: AdminKitStats[];
  /** Learners with an active certificate who never made an order (email segment `graduated_no_order`). */
  leads: { graduatedNoOrder: number };
  reviews: AdminReviewStats;
  courses: AdminCourseStats[];
  simulator: AdminSimulatorStats[];
}

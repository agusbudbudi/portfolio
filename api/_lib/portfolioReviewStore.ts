// Portfolio Review rows (see src/types/portfolioReview.ts). Every status change
// is a conditional UPDATE on the expected current status, so two admins (or an
// admin and the learner) acting at once can't both win.
import { getClient, migrate } from './turso.js';
import type { ReviewEmailData } from './portfolioReviewEmailContent.js';
import type {
  AdminPortfolioReview, MentorQueueItem, MentorReview, PortfolioReview, PortfolioReviewDetail, PortfolioReviewSettings,
  PortfolioReviewSource, PortfolioReviewStatus, PublicReviewBadge, ReviewPaymentChoice, ReviewSnapshot, RevisionResult,
} from '../../src/types/portfolioReview.js';
import {
  addWorkingDaysWib, DEFAULT_REVIEW_SETTINGS, MENTOR_LOAD_STATUSES, normalizeReviewSettings, MENTOR_VISIBLE_STATUSES, PAID_REVIEW_STATUSES, PAYMENT_WINDOW_HOURS,
  RESULT_VISIBLE_STATUSES, REVIEW_SLA_WORKING_DAYS, REVISION_SLA_WORKING_DAYS, REVISION_WINDOW_DAYS,
} from '../../src/lib/portfolioReview.js';

type Row = Record<string, unknown>;

const SETTINGS_KEY = 'review-settings';

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const BASE_SELECT = `SELECT r.*, m.name AS mentor_name, m.avatar AS mentor_avatar, u.name AS mentee_name, u.avatar_url AS mentee_avatar
  FROM portfolio_reviews r LEFT JOIN mentors m ON m.id = r.mentor_id LEFT JOIN users u ON u.id = r.mentee_user_id`;

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value) return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

function snapshotOf(row: Row): ReviewSnapshot {
  return JSON.parse(row.snapshot as string) as ReviewSnapshot;
}

/**
 * A mentor never needs the learner's payment details (who sent the transfer,
 * how, the proof, why it was rejected): blank them before a review reaches a
 * mentor (personal data, minimum necessary).
 */
function withoutPayment<T extends PortfolioReview>(review: T): T {
  return { ...review, paymentSender: null, paymentMethod: null, hasPaymentProof: false, paymentRejectReason: null };
}

function toReview(row: Row): PortfolioReview {
  const snap = snapshotOf(row);
  return {
    id: row.id as string,
    projectId: row.project_id as string,
    projectTitle: snap.projectTitle,
    product: snap.product,
    mentorId: row.mentor_id as string,
    mentorName: str(row.mentor_name) ?? 'Mentor',
    mentorAvatar: str(row.mentor_avatar) ?? undefined,
    status: row.status as PortfolioReviewStatus,
    source: row.source as PortfolioReviewSource,
    menteeNote: (row.mentee_note as string) ?? '',
    price: Number(row.price),
    hasPaymentProof: !!row.payment_proof_path,
    paymentSender: str(row.payment_sender),
    paymentMethod: parseJson<ReviewPaymentChoice | null>(row.payment_method, null),
    paymentSubmittedAt: str(row.payment_submitted_at),
    paymentRejectReason: str(row.payment_reject_reason),
    slaDueAt: str(row.sla_due_at),
    submittedAt: str(row.submitted_at),
    reviewedAt: str(row.reviewed_at),
    closedAt: str(row.closed_at),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function toAdmin(row: Row): AdminPortfolioReview {
  return {
    ...toReview(row),
    menteeUserId: row.mentee_user_id as string,
    menteeName: str(row.mentee_name) ?? 'Mentee',
    menteeAvatar: str(row.mentee_avatar) ?? undefined,
    menteeEmail: str(row.mentee_email) ?? '',
    paymentReviewedAt: str(row.payment_reviewed_at),
    rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
    ratingComment: str(row.rating_comment),
    onlinePayment: null,
  };
}

// ---- settings --------------------------------------------------------------

export async function readReviewSettings(): Promise<{ settings: PortfolioReviewSettings; updatedAt: string | null }> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT data, updated_at FROM config_documents WHERE key = ?', args: [SETTINGS_KEY] });
  const row = result.rows[0];
  if (!row) return { settings: DEFAULT_REVIEW_SETTINGS, updatedAt: null };
  return { settings: normalizeReviewSettings(JSON.parse(row.data as string)), updatedAt: (row.updated_at as string | null) ?? null };
}

/** Compare-and-swap on updated_at, like the other config documents. */
export async function writeReviewSettings(
  settings: PortfolioReviewSettings,
  expectedUpdatedAt: string | null
): Promise<{ ok: true; updatedAt: string } | { ok: false }> {
  await migrate();
  const updatedAt = new Date().toISOString();
  const result = await getClient().execute({
    sql: `INSERT INTO config_documents (key, data, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
          WHERE config_documents.updated_at IS ?`,
    args: [SETTINGS_KEY, JSON.stringify(settings), updatedAt, expectedUpdatedAt],
  });
  return result.rowsAffected === 0 ? { ok: false } : { ok: true, updatedAt };
}

// ---- housekeeping -----------------------------------------------------------

/**
 * Time-based transitions, applied lazily before reads (no cron): unpaid
 * requests past the payment window become `expired`; a sent review whose
 * revision window passed unused becomes `closed`.
 */
// The sweep is two UPDATEs on a remote database: running it on every read made
// each page open wait on a write. Once a minute per warm instance is enough
// (a status may lag by up to a minute); tests pass an explicit time to force it.
const SWEEP_INTERVAL_MS = 60_000;
let lastSweepAt = 0;

export async function expireUnpaid(nowIso?: string): Promise<void> {
  await migrate();
  if (nowIso === undefined) {
    if (Date.now() - lastSweepAt < SWEEP_INTERVAL_MS) return;
    lastSweepAt = Date.now();
    nowIso = new Date().toISOString();
  }
  const cutoff = new Date(Date.parse(nowIso) - PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  const revisionCutoff = new Date(Date.parse(nowIso) - REVISION_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await getClient().batch([
    {
      sql: `UPDATE portfolio_reviews SET status = 'expired', updated_at = ?
            WHERE (status = 'awaiting_payment' AND created_at < ?)
               OR (status = 'payment_rejected' AND payment_reviewed_at < ?)`,
      args: [nowIso, cutoff, cutoff],
    },
    {
      sql: `UPDATE portfolio_reviews SET status = 'closed', closed_at = ?, updated_at = ?
            WHERE status = 'reviewed' AND reviewed_at < ?`,
      args: [nowIso, nowIso, revisionCutoff],
    },
  ], 'write');
}

/** Active (paid, unfinished) reviews per mentor, for quotas. */
export async function mentorLoads(): Promise<Record<string, number>> {
  await migrate();
  const placeholders = MENTOR_LOAD_STATUSES.map(() => '?').join(',');
  const result = await getClient().execute({
    sql: `SELECT mentor_id, COUNT(*) AS n FROM portfolio_reviews WHERE status IN (${placeholders}) GROUP BY mentor_id`,
    args: [...MENTOR_LOAD_STATUSES],
  });
  return Object.fromEntries(result.rows.map((r) => [r.mentor_id as string, Number(r.n)]));
}

// ---- mentee ----------------------------------------------------------------

export interface CreateReviewInput {
  id: string;
  menteeUserId: string;
  mentorId: string;
  projectId: string;
  source: PortfolioReviewSource;
  snapshot: ReviewSnapshot;
  menteeNote: string;
  price: number;
}

export type CreateResult = { ok: true; review: PortfolioReview } | { ok: false; error: 'active_exists' };

export async function createReview(input: CreateReviewInput): Promise<CreateResult> {
  await migrate();
  const now = new Date().toISOString();
  try {
    await getClient().execute({
      sql: `INSERT INTO portfolio_reviews
              (id, mentee_user_id, mentor_id, project_id, status, source, snapshot, mentee_note, price, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'awaiting_payment', ?, ?, ?, ?, ?, ?)`,
      args: [
        input.id, input.menteeUserId, input.mentorId, input.projectId, input.source,
        JSON.stringify(input.snapshot), input.menteeNote, input.price, now, now,
      ],
    });
  } catch (err) {
    if (err instanceof Error && /UNIQUE/i.test(err.message)) return { ok: false, error: 'active_exists' };
    throw err;
  }
  const review = await readReviewRow(input.id);
  return { ok: true, review: toReview(review!) };
}

async function readReviewRow(id: string): Promise<Row | null> {
  await migrate();
  const result = await getClient().execute({ sql: `${BASE_SELECT} WHERE r.id = ?`, args: [id] });
  return (result.rows[0] as Row | undefined) ?? null;
}

export async function listMenteeReviews(userId: string): Promise<PortfolioReview[]> {
  await expireUnpaid();
  const result = await getClient().execute({
    sql: `${BASE_SELECT} WHERE r.mentee_user_id = ? ORDER BY r.created_at DESC`,
    args: [userId],
  });
  return result.rows.map((r) => toReview(r as Row));
}

/** The learner has a payment-confirmed review of this project (unlocks the full answer keys). */
export async function hasPaidReview(userId: string, projectId: string): Promise<boolean> {
  await migrate();
  const placeholders = PAID_REVIEW_STATUSES.map(() => '?').join(', ');
  const result = await getClient().execute({
    sql: `SELECT 1 FROM portfolio_reviews WHERE mentee_user_id = ? AND project_id = ? AND status IN (${placeholders}) LIMIT 1`,
    args: [userId, projectId, ...PAID_REVIEW_STATUSES],
  });
  return result.rows.length > 0;
}

export interface Viewer {
  userId: string;
  isAdmin: boolean;
  /** The caller's mentor id, when they are a verified mentor. */
  mentorId: string | null;
}

/**
 * The review as `viewer` may see it, or null. The learner owns it; the
 * assigned mentor sees it once paid; admins see everything. The mentor's
 * review reaches the learner only after it is sent.
 */
export async function readReviewForViewer(id: string, viewer: Viewer): Promise<PortfolioReviewDetail | null> {
  await expireUnpaid();
  const row = await readReviewRow(id);
  if (!row) return null;
  const status = row.status as PortfolioReviewStatus;
  let viewerRole: PortfolioReviewDetail['viewerRole'];
  if (row.mentee_user_id === viewer.userId) viewerRole = 'mentee';
  else if (viewer.mentorId && row.mentor_id === viewer.mentorId && MENTOR_VISIBLE_STATUSES.includes(status)) viewerRole = 'mentor';
  else if (viewer.isAdmin) viewerRole = 'admin';
  else return null;

  const review = parseJson<MentorReview | null>(row.review, null);
  const base = toReview(row);
  return {
    ...(viewerRole === 'mentor' ? withoutPayment(base) : base),
    snapshot: snapshotOf(row),
    review: viewerRole === 'mentee' && !RESULT_VISIBLE_STATUSES.includes(status) ? null : review,
    actionsDone: parseJson<Record<string, string>>(row.actions_done, {}),
    menteeName: viewerRole === 'mentee' ? undefined : str(row.mentee_name) ?? 'Mentee',
    menteeAvatar: viewerRole === 'mentee' ? undefined : str(row.mentee_avatar) ?? undefined,
    viewerRole,
    revisionSnapshot: parseJson<ReviewSnapshot | null>(row.revision_snapshot, null),
    revisionSubmittedAt: str(row.revision_submitted_at),
    revisionResult: parseJson<RevisionResult | null>(row.revision_result, null),
    rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
    ratingComment: str(row.rating_comment),
    badgeHidden: Number(row.badge_hidden) === 1,
  };
}

/** Learner-only read (payment flow). */
export async function readReviewDetail(id: string, userId: string): Promise<PortfolioReviewDetail | null> {
  const detail = await readReviewForViewer(id, { userId, isAdmin: false, mentorId: null });
  return detail?.viewerRole === 'mentee' ? detail : null;
}

export interface PaymentProofRef {
  path: string;
  contentType: string;
  menteeUserId: string;
}

export async function readPaymentProof(id: string): Promise<PaymentProofRef | null> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT payment_proof_path, payment_proof_type, mentee_user_id FROM portfolio_reviews WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0];
  if (!row?.payment_proof_path) return null;
  return {
    path: row.payment_proof_path as string,
    contentType: (row.payment_proof_type as string | null) ?? 'application/octet-stream',
    menteeUserId: row.mentee_user_id as string,
  };
}

export async function submitPayment(
  id: string,
  userId: string,
  proof: { path: string; contentType: string; sender: string; method: ReviewPaymentChoice }
): Promise<PortfolioReview | null> {
  await expireUnpaid();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET status = 'payment_submitted', payment_proof_path = ?, payment_proof_type = ?, payment_sender = ?, payment_method = ?,
                payment_submitted_at = ?, payment_reject_reason = NULL, updated_at = ?
          WHERE id = ? AND mentee_user_id = ? AND status IN ('awaiting_payment','payment_rejected')`,
    args: [proof.path, proof.contentType, proof.sender, JSON.stringify(proof.method), now, now, id, userId],
  });
  if (result.rowsAffected === 0) return null;
  const row = await readReviewRow(id);
  return row ? toReview(row) : null;
}

export async function cancelByMentee(id: string, userId: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET status = 'cancelled', closed_at = ?, updated_at = ?
          WHERE id = ? AND mentee_user_id = ? AND status IN ('awaiting_payment','payment_submitted','payment_rejected')`,
    args: [now, now, id, userId],
  });
  return result.rowsAffected > 0;
}

/**
 * Paid online (verified with the gateway): straight to the mentor's queue, no
 * proof to check; the mentor's working-day clock starts now. Also revives a
 * request that expired while the learner was paying (the money arrived). False
 * when the request was cancelled, is already paid, or a newer active request
 * of the same project exists: the caller flags the payment for a refund.
 */
export async function confirmOnlinePayment(id: string, method: ReviewPaymentChoice, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const due = addWorkingDaysWib(nowIso, REVIEW_SLA_WORKING_DAYS);
  try {
    const result = await getClient().execute({
      sql: `UPDATE portfolio_reviews
              SET status = 'submitted', payment_method = ?, payment_reviewed_by = NULL, payment_reviewed_at = ?, payment_reject_reason = NULL,
                  submitted_at = ?, sla_due_at = ?, updated_at = ?
            WHERE id = ? AND status IN ('awaiting_payment','payment_submitted','payment_rejected','expired')`,
      args: [JSON.stringify(method), nowIso, nowIso, due, nowIso, id],
    });
    return result.rowsAffected > 0;
  } catch (err) {
    // Reviving an expired request clashes with a newer active one of the same project.
    if (err instanceof Error && /UNIQUE/i.test(err.message)) return false;
    throw err;
  }
}

/** Owner, status and payment window of a review (online checkout). */
export async function readReviewPaymentContext(id: string): Promise<{
  menteeUserId: string; status: PortfolioReviewStatus; price: number; projectId: string; product: string;
  createdAt: string; paymentReviewedAt: string | null; menteeName: string; menteeEmail: string;
} | null> {
  await expireUnpaid();
  const result = await getClient().execute({
    sql: `SELECT r.mentee_user_id, r.status, r.price, r.project_id, r.snapshot, r.created_at, r.payment_reviewed_at, u.name AS mentee_name, u.email AS mentee_email
            FROM portfolio_reviews r LEFT JOIN users u ON u.id = r.mentee_user_id WHERE r.id = ?`,
    args: [id],
  });
  const row = result.rows[0] as Row | undefined;
  if (!row) return null;
  return {
    menteeUserId: row.mentee_user_id as string,
    status: row.status as PortfolioReviewStatus,
    price: Number(row.price),
    projectId: row.project_id as string,
    product: snapshotOf(row).product,
    createdAt: row.created_at as string,
    paymentReviewedAt: str(row.payment_reviewed_at),
    menteeName: str(row.mentee_name) ?? '',
    menteeEmail: str(row.mentee_email) ?? '',
  };
}

// ---- admin -----------------------------------------------------------------

export async function listAdminReviews(): Promise<AdminPortfolioReview[]> {
  await expireUnpaid();
  const result = await getClient().execute(
    `SELECT r.*, m.name AS mentor_name, m.avatar AS mentor_avatar, u.name AS mentee_name, u.avatar_url AS mentee_avatar, u.email AS mentee_email
       FROM portfolio_reviews r
       LEFT JOIN mentors m ON m.id = r.mentor_id
       LEFT JOIN users u ON u.id = r.mentee_user_id
      ORDER BY r.updated_at DESC`
  );
  return result.rows.map((r) => toAdmin(r as Row));
}

/** payment_submitted → submitted; the mentor's working-day clock starts now. */
export async function confirmPayment(id: string, adminId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const due = addWorkingDaysWib(nowIso, REVIEW_SLA_WORKING_DAYS);
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET status = 'submitted', payment_reviewed_by = ?, payment_reviewed_at = ?, submitted_at = ?, sla_due_at = ?, updated_at = ?
          WHERE id = ? AND status = 'payment_submitted'`,
    args: [adminId, nowIso, nowIso, due, nowIso, id],
  });
  return result.rowsAffected > 0;
}

/** Facts for the purchase analytics events: who paid, for what, how much. No personal data. */
export async function readPurchaseFacts(id: string): Promise<{ menteeUserId: string; projectId: string; price: number } | null> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT mentee_user_id, project_id, price FROM portfolio_reviews WHERE id = ?',
    args: [id],
  });
  const row = result.rows[0] as Row | undefined;
  if (!row) return null;
  return {
    menteeUserId: row.mentee_user_id as string,
    projectId: row.project_id as string,
    price: Number(row.price) || 0,
  };
}

export async function rejectPayment(id: string, adminId: string, reason: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  // The payment window restarts from the rejection (see expireUnpaid).
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET status = 'payment_rejected', payment_reviewed_by = ?, payment_reviewed_at = ?, payment_reject_reason = ?, updated_at = ?
          WHERE id = ? AND status = 'payment_submitted'`,
    args: [adminId, now, reason, now, id],
  });
  return result.rowsAffected > 0;
}

/**
 * Hand a paid review to another mentor; a fresh deadline starts. A review
 * (submitted / in_review) goes back to submitted with 3 working days; a
 * revision waiting to be checked stays revision_submitted with 2. The new
 * mentor's account (`mentorUserId`) must not be the learner's own.
 */
export async function reassignReview(id: string, mentorId: string, mentorUserId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const reviewDue = addWorkingDaysWib(nowIso, REVIEW_SLA_WORKING_DAYS);
  const revisionDue = addWorkingDaysWib(nowIso, REVISION_SLA_WORKING_DAYS);
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET mentor_id = ?,
                status = CASE WHEN status = 'revision_submitted' THEN 'revision_submitted' ELSE 'submitted' END,
                sla_due_at = CASE WHEN status = 'revision_submitted' THEN ? ELSE ? END,
                updated_at = ?
          WHERE id = ? AND status IN ('submitted','in_review','revision_submitted') AND mentor_id <> ? AND mentee_user_id <> ?`,
    args: [mentorId, revisionDue, reviewDue, nowIso, id, mentorId, mentorUserId],
  });
  return result.rowsAffected > 0;
}

/** Admin cancel after payment (refund handled outside the app). */
export async function cancelByAdmin(id: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET status = 'cancelled', closed_at = ?, updated_at = ?
          WHERE id = ? AND status IN ('awaiting_payment','payment_submitted','payment_rejected','submitted','in_review')`,
    args: [now, now, id],
  });
  return result.rowsAffected > 0;
}

// ---- mentor (stage 2) -------------------------------------------------------

export async function listMentorQueue(mentorId: string): Promise<MentorQueueItem[]> {
  await migrate();
  const placeholders = MENTOR_VISIBLE_STATUSES.map(() => '?').join(',');
  const result = await getClient().execute({
    sql: `${BASE_SELECT} WHERE r.mentor_id = ? AND r.status IN (${placeholders})
          ORDER BY CASE r.status WHEN 'in_review' THEN 0 WHEN 'submitted' THEN 1 WHEN 'revision_submitted' THEN 2 ELSE 3 END,
                   r.sla_due_at ASC, r.updated_at DESC`,
    args: [mentorId, ...MENTOR_VISIBLE_STATUSES],
  });
  return result.rows.map((r) => ({
    ...withoutPayment(toReview(r as Row)),
    menteeName: str((r as Row).mentee_name) ?? 'Mentee',
    menteeAvatar: str((r as Row).mentee_avatar) ?? undefined,
  }));
}

/**
 * submitted → in_review (the mentor opened it). Only the first open writes:
 * reopening an in_review review must not bump updated_at, or a draft already
 * on screen (another tab, a double-mounted effect) would fail its next save.
 */
export async function startReview(id: string, mentorId: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET status = 'in_review', updated_at = ?
          WHERE id = ? AND mentor_id = ? AND status = 'submitted'`,
    args: [now, id, mentorId],
  });
  return result.rowsAffected > 0;
}

export type SaveDraftResult = { ok: true; updatedAt: string } | { ok: false; error: 'conflict' | 'invalid_status' };

/** Autosave of the mentor's draft: compare-and-swap on updated_at (two tabs can't overwrite each other). */
export async function saveMentorReview(
  id: string, mentorId: string, review: MentorReview, expectedUpdatedAt: string
): Promise<SaveDraftResult> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET review = ?, updated_at = ?
          WHERE id = ? AND mentor_id = ? AND status = 'in_review' AND updated_at = ?`,
    args: [JSON.stringify(review), now, id, mentorId, expectedUpdatedAt],
  });
  if (result.rowsAffected > 0) return { ok: true, updatedAt: now };
  const row = await readReviewRow(id);
  return { ok: false, error: row && row.status === 'in_review' && row.mentor_id === mentorId ? 'conflict' : 'invalid_status' };
}

/** in_review → reviewed with the final review. Readiness is checked by the caller. */
export async function submitMentorReview(id: string, mentorId: string, review: MentorReview): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET review = ?, status = 'reviewed', reviewed_at = ?, updated_at = ?
          WHERE id = ? AND mentor_id = ? AND status = 'in_review'`,
    args: [JSON.stringify(review), now, now, id, mentorId],
  });
  return result.rowsAffected > 0;
}

/** The learner ticks (or unticks) an action item of a sent review. */
export async function setActionDone(id: string, userId: string, actionId: string, done: boolean): Promise<Record<string, string> | null> {
  await migrate();
  const row = await readReviewRow(id);
  if (!row || row.mentee_user_id !== userId) return null;
  if (!RESULT_VISIBLE_STATUSES.includes(row.status as PortfolioReviewStatus)) return null;
  const review = parseJson<MentorReview | null>(row.review, null);
  if (!review?.actions.some((a) => a.id === actionId)) return null;
  const actionsDone = parseJson<Record<string, string>>(row.actions_done, {});
  if (done) actionsDone[actionId] = actionsDone[actionId] ?? new Date().toISOString();
  else delete actionsDone[actionId];
  await getClient().execute({
    sql: 'UPDATE portfolio_reviews SET actions_done = ? WHERE id = ? AND mentee_user_id = ?',
    args: [JSON.stringify(actionsDone), id, userId],
  });
  return actionsDone;
}

// ---- stage 3: revision, rating, badge ----------------------------------------

/** reviewed → revision_submitted with the learner's current work; the mentor gets 2 working days. */
export async function requestRevision(id: string, userId: string, snapshot: ReviewSnapshot, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const windowStart = new Date(Date.parse(nowIso) - REVISION_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET status = 'revision_submitted', revision_snapshot = ?, revision_submitted_at = ?, snapshot_revision = 2,
                sla_due_at = ?, updated_at = ?
          WHERE id = ? AND mentee_user_id = ? AND status = 'reviewed' AND reviewed_at >= ?`,
    args: [JSON.stringify(snapshot), nowIso, addWorkingDaysWib(nowIso, REVISION_SLA_WORKING_DAYS), nowIso, id, userId, windowStart],
  });
  return result.rowsAffected > 0;
}

/** revision_submitted → closed with the mentor's check. */
export async function submitRevisionResult(id: string, mentorId: string, result: RevisionResult): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const r = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET revision_result = ?, status = 'closed', closed_at = ?, updated_at = ?
          WHERE id = ? AND mentor_id = ? AND status = 'revision_submitted'`,
    args: [JSON.stringify(result), now, now, id, mentorId],
  });
  return r.rowsAffected > 0;
}

/** The learner closes a sent review without using the revision round, rating it at the same time. */
export async function closeWithRating(id: string, userId: string, rating: number, comment: string): Promise<boolean> {
  await migrate();
  const now = new Date().toISOString();
  const r = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET status = 'closed', closed_at = ?, rating = ?, rating_comment = ?, updated_at = ?
          WHERE id = ? AND mentee_user_id = ? AND status = 'reviewed'`,
    args: [now, rating, comment || null, now, id, userId],
  });
  return r.rowsAffected > 0;
}

/** Rate a closed review once. */
export async function rateReview(id: string, userId: string, rating: number, comment: string): Promise<boolean> {
  await migrate();
  const r = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET rating = ?, rating_comment = ?
          WHERE id = ? AND mentee_user_id = ? AND status = 'closed' AND rating IS NULL`,
    args: [rating, comment || null, id, userId],
  });
  return r.rowsAffected > 0;
}

export async function setBadgeHidden(id: string, userId: string, hidden: boolean): Promise<boolean> {
  await migrate();
  const r = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET badge_hidden = ? WHERE id = ? AND mentee_user_id = ? AND status = 'closed'`,
    args: [hidden ? 1 : 0, id, userId],
  });
  return r.rowsAffected > 0;
}

/** Badge for a public simulator portfolio link: the owner's latest closed, visible review of that project. */
export async function readBadgeByShareId(shareId: string): Promise<PublicReviewBadge | null> {
  await expireUnpaid();
  const result = await getClient().execute({
    sql: `SELECT m.name AS mentor_name, m.avatar AS mentor_avatar, r.closed_at
            FROM qa_simulator_progress p
            JOIN portfolio_reviews r ON r.mentee_user_id = p.user_id AND r.project_id = p.project_id
            LEFT JOIN mentors m ON m.id = r.mentor_id
           WHERE p.share_id = ? AND r.status = 'closed' AND r.badge_hidden = 0 AND r.reviewed_at IS NOT NULL
           ORDER BY r.closed_at DESC LIMIT 1`,
    args: [shareId],
  });
  const row = result.rows[0];
  if (!row) return null;
  return { mentorName: str(row.mentor_name) ?? 'Mentor', mentorAvatar: str(row.mentor_avatar) ?? undefined, closedAt: row.closed_at as string };
}

/** Badge for a public simulator certificate (/c/:code): the holder's closed, visible review of that project. */
export async function readBadgeByCertificateCode(code: string): Promise<PublicReviewBadge | null> {
  await expireUnpaid();
  const result = await getClient().execute({
    sql: `SELECT m.name AS mentor_name, m.avatar AS mentor_avatar, r.closed_at
            FROM certificates c
            JOIN portfolio_reviews r ON r.mentee_user_id = c.user_id AND r.project_id = c.program_id
            LEFT JOIN mentors m ON m.id = r.mentor_id
           WHERE c.code = ? AND c.kind = 'simulator' AND c.revoked_at IS NULL
             AND r.status = 'closed' AND r.badge_hidden = 0 AND r.reviewed_at IS NOT NULL
           ORDER BY r.closed_at DESC LIMIT 1`,
    args: [code],
  });
  const row = result.rows[0];
  if (!row) return null;
  return { mentorName: str(row.mentor_name) ?? 'Mentor', mentorAvatar: str(row.mentor_avatar) ?? undefined, closedAt: row.closed_at as string };
}

/** Owner's own badge for a project (owner portfolio page), hidden or not. */
export async function readOwnBadge(userId: string, projectId: string): Promise<(PublicReviewBadge & { reviewId: string; hidden: boolean }) | null> {
  await expireUnpaid();
  const result = await getClient().execute({
    sql: `SELECT r.id, r.badge_hidden, r.closed_at, m.name AS mentor_name, m.avatar AS mentor_avatar
            FROM portfolio_reviews r LEFT JOIN mentors m ON m.id = r.mentor_id
           WHERE r.mentee_user_id = ? AND r.project_id = ? AND r.status = 'closed' AND r.reviewed_at IS NOT NULL
           ORDER BY r.closed_at DESC LIMIT 1`,
    args: [userId, projectId],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    reviewId: row.id as string,
    hidden: Number(row.badge_hidden) === 1,
    mentorName: str(row.mentor_name) ?? 'Mentor',
    mentorAvatar: str(row.mentor_avatar) ?? undefined,
    closedAt: row.closed_at as string,
  };
}

export interface NotifyContext {
  mentee: { userId: string; email: string; name: string } | null;
  /** Null when the mentor has no linked account (nobody to email). */
  mentor: { userId: string; email: string; name: string } | null;
  data: ReviewEmailData;
}

/** Who to email about a review (mentor's account through mentors.user_id) and what the email shows. */
export async function readNotifyContext(id: string): Promise<NotifyContext | null> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT r.id, r.snapshot, r.price, r.payment_method, r.payment_reject_reason, r.payment_reviewed_at, r.sla_due_at,
                 r.reviewed_at, r.mentee_note, r.review, r.actions_done, r.revision_result,
                 mu.id AS mentee_id, mu.email AS mentee_email, mu.name AS mentee_name,
                 tu.id AS mentor_user_id, tu.email AS mentor_email, m.name AS mentor_name
            FROM portfolio_reviews r
            LEFT JOIN users mu ON mu.id = r.mentee_user_id
            LEFT JOIN mentors m ON m.id = r.mentor_id
            LEFT JOIN users tu ON tu.id = m.user_id
           WHERE r.id = ?`,
    args: [id],
  });
  const row = result.rows[0] as Row | undefined;
  if (!row) return null;
  const menteeName = str(row.mentee_name) ?? '';
  const mentorName = str(row.mentor_name) ?? '';
  return {
    mentee: row.mentee_email ? { userId: row.mentee_id as string, email: row.mentee_email as string, name: menteeName } : null,
    mentor: row.mentor_email ? { userId: row.mentor_user_id as string, email: row.mentor_email as string, name: mentorName } : null,
    data: {
      reviewId: row.id as string,
      snapshot: snapshotOf(row),
      menteeName,
      mentorName,
      price: Number(row.price) || 0,
      paymentMethodName: parseJson<ReviewPaymentChoice | null>(row.payment_method, null)?.name ?? null,
      paymentRejectReason: str(row.payment_reject_reason),
      paymentReviewedAt: str(row.payment_reviewed_at),
      slaDueAt: str(row.sla_due_at),
      reviewedAt: str(row.reviewed_at),
      menteeNote: str(row.mentee_note) ?? '',
      review: parseJson<MentorReview | null>(row.review, null),
      actionsDone: parseJson<Record<string, string>>(row.actions_done, {}),
      revisionResult: parseJson<RevisionResult | null>(row.revision_result, null),
    },
  };
}

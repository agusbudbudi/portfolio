// Portfolio Review rows (see src/types/portfolioReview.ts). Every status change
// is a conditional UPDATE on the expected current status, so two admins (or an
// admin and the learner) acting at once can't both win.
import { getClient, migrate } from './turso.js';
import type {
  AdminPortfolioReview, PortfolioReview, PortfolioReviewDetail, PortfolioReviewSettings, PortfolioReviewSource,
  PortfolioReviewStatus, ReviewSnapshot,
} from '../../src/types/portfolioReview.js';
import {
  addWorkingDaysWib, DEFAULT_REVIEW_SETTINGS, MENTOR_LOAD_STATUSES, PAYMENT_WINDOW_HOURS, REVIEW_SLA_WORKING_DAYS,
} from '../../src/lib/portfolioReview.js';

type Row = Record<string, unknown>;

const SETTINGS_KEY = 'review-settings';

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const BASE_SELECT = `SELECT r.*, m.name AS mentor_name, m.avatar AS mentor_avatar
  FROM portfolio_reviews r LEFT JOIN mentors m ON m.id = r.mentor_id`;

function snapshotOf(row: Row): ReviewSnapshot {
  return JSON.parse(row.snapshot as string) as ReviewSnapshot;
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
    menteeEmail: str(row.mentee_email) ?? '',
    paymentReviewedAt: str(row.payment_reviewed_at),
  };
}

// ---- settings --------------------------------------------------------------

export async function readReviewSettings(): Promise<{ settings: PortfolioReviewSettings; updatedAt: string | null }> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT data, updated_at FROM config_documents WHERE key = ?', args: [SETTINGS_KEY] });
  const row = result.rows[0];
  if (!row) return { settings: DEFAULT_REVIEW_SETTINGS, updatedAt: null };
  return { settings: JSON.parse(row.data as string) as PortfolioReviewSettings, updatedAt: (row.updated_at as string | null) ?? null };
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

/** Unpaid requests past the payment window become `expired`. Cheap; run before reads. */
export async function expireUnpaid(nowIso = new Date().toISOString()): Promise<void> {
  await migrate();
  const cutoff = new Date(Date.parse(nowIso) - PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  await getClient().execute({
    sql: `UPDATE portfolio_reviews SET status = 'expired', updated_at = ?
          WHERE (status = 'awaiting_payment' AND created_at < ?)
             OR (status = 'payment_rejected' AND payment_reviewed_at < ?)`,
    args: [nowIso, cutoff, cutoff],
  });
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

/** The review if `userId` owns it (or `asAdmin`), with its snapshot. */
export async function readReviewDetail(id: string, userId: string, asAdmin: boolean): Promise<PortfolioReviewDetail | null> {
  await expireUnpaid();
  const row = await readReviewRow(id);
  if (!row) return null;
  if (!asAdmin && row.mentee_user_id !== userId) return null;
  return { ...toReview(row), snapshot: snapshotOf(row) };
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
  proof: { path: string; contentType: string; sender: string }
): Promise<PortfolioReview | null> {
  await expireUnpaid();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews
            SET status = 'payment_submitted', payment_proof_path = ?, payment_proof_type = ?, payment_sender = ?,
                payment_submitted_at = ?, payment_reject_reason = NULL, updated_at = ?
          WHERE id = ? AND mentee_user_id = ? AND status IN ('awaiting_payment','payment_rejected')`,
    args: [proof.path, proof.contentType, proof.sender, now, now, id, userId],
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

// ---- admin -----------------------------------------------------------------

export async function listAdminReviews(): Promise<AdminPortfolioReview[]> {
  await expireUnpaid();
  const result = await getClient().execute(
    `SELECT r.*, m.name AS mentor_name, m.avatar AS mentor_avatar, u.name AS mentee_name, u.email AS mentee_email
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

/** Hand a paid review to another mentor; a fresh deadline starts. */
export async function reassignReview(id: string, mentorId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const due = addWorkingDaysWib(nowIso, REVIEW_SLA_WORKING_DAYS);
  const result = await getClient().execute({
    sql: `UPDATE portfolio_reviews SET mentor_id = ?, status = 'submitted', sla_due_at = ?, updated_at = ?
          WHERE id = ? AND status IN ('submitted','in_review') AND mentor_id <> ?`,
    args: [mentorId, due, nowIso, id, mentorId],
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

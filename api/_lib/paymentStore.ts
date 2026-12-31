// `payments` rows: one per online checkout (see src/lib/onlinePayment.ts).
// Status changes are conditional UPDATEs so a webhook and a status poll racing
// each other settle a payment once.
import { getClient, migrate } from './turso.js';
import type { PaymentPurpose, PaymentStatus } from '../../src/lib/onlinePayment.js';

type Row = Record<string, unknown>;

export interface PaymentRecord {
  id: string;
  userId: string;
  purpose: PaymentPurpose;
  refId: string;
  amount: number;
  status: PaymentStatus;
  provider: string;
  providerPaymentId: string | null;
  providerTxId: string | null;
  checkoutUrl: string | null;
  paymentMethod: string | null;
  expiresAt: string;
  paidAt: string | null;
  fulfilledAt: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

function toPayment(row: Row): PaymentRecord {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    purpose: row.purpose as PaymentPurpose,
    refId: row.ref_id as string,
    amount: Number(row.amount),
    status: row.status as PaymentStatus,
    provider: row.provider as string,
    providerPaymentId: str(row.provider_payment_id),
    providerTxId: str(row.provider_tx_id),
    checkoutUrl: str(row.checkout_url),
    paymentMethod: str(row.payment_method),
    expiresAt: row.expires_at as string,
    paidAt: str(row.paid_at),
    fulfilledAt: str(row.fulfilled_at),
    lastCheckedAt: str(row.last_checked_at),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export interface InsertPaymentInput {
  id: string;
  userId: string;
  purpose: PaymentPurpose;
  refId: string;
  amount: number;
  provider: string;
  providerPaymentId: string;
  providerTxId: string | null;
  checkoutUrl: string;
  expiresAt: string;
}

export async function insertPayment(input: InsertPaymentInput): Promise<PaymentRecord> {
  await migrate();
  const now = new Date().toISOString();
  await getClient().execute({
    sql: `INSERT INTO payments
            (id, user_id, purpose, ref_id, amount, status, provider, provider_payment_id, provider_tx_id, checkout_url, expires_at, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.id, input.userId, input.purpose, input.refId, input.amount, input.provider,
      input.providerPaymentId, input.providerTxId, input.checkoutUrl, input.expiresAt, now, now,
    ],
  });
  return (await readPayment(input.id))!;
}

export async function readPayment(id: string): Promise<PaymentRecord | null> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT * FROM payments WHERE id = ?', args: [id] });
  const row = result.rows[0] as Row | undefined;
  return row ? toPayment(row) : null;
}

/** Every payment of one thing (newest first). */
export async function listPaymentsFor(purpose: PaymentPurpose, refId: string): Promise<PaymentRecord[]> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT * FROM payments WHERE purpose = ? AND ref_id = ? ORDER BY created_at DESC',
    args: [purpose, refId],
  });
  return result.rows.map((r) => toPayment(r as Row));
}

/** Paid payments of a purpose (admin list: method, needs-refund flag). */
export async function listPaidPayments(purpose: PaymentPurpose): Promise<PaymentRecord[]> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT * FROM payments WHERE purpose = ? AND status = 'paid' ORDER BY paid_at DESC`,
    args: [purpose],
  });
  return result.rows.map((r) => toPayment(r as Row));
}

/** The payment a webhook is about: any of its ids may be our provider payment id or transaction id. */
export async function findPaymentByProviderIds(provider: string, ids: string[]): Promise<PaymentRecord | null> {
  if (ids.length === 0) return null;
  await migrate();
  const ph = ids.map(() => '?').join(',');
  const result = await getClient().execute({
    sql: `SELECT * FROM payments WHERE provider = ? AND (provider_payment_id IN (${ph}) OR provider_tx_id IN (${ph}))
          ORDER BY created_at DESC LIMIT 1`,
    args: [provider, ...ids, ...ids],
  });
  const row = result.rows[0] as Row | undefined;
  return row ? toPayment(row) : null;
}

/**
 * Claim a status check (throttle: the gateway allows 50 requests a minute).
 * Returns false when another check ran less than `intervalMs` ago.
 */
export async function claimCheck(id: string, intervalMs: number, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const since = new Date(Date.parse(nowIso) - intervalMs).toISOString();
  const result = await getClient().execute({
    sql: `UPDATE payments SET last_checked_at = ? WHERE id = ? AND (last_checked_at IS NULL OR last_checked_at < ?)`,
    args: [nowIso, id, since],
  });
  return result.rowsAffected > 0;
}

/**
 * Record a verified payment. Also from `expired` / `cancelled`: the money
 * arrived anyway, so it is never lost track of. Returns false when already paid.
 */
export async function markPaid(id: string, method: string | null, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE payments SET status = 'paid', paid_at = ?, payment_method = COALESCE(?, payment_method), updated_at = ?
          WHERE id = ? AND status <> 'paid'`,
    args: [nowIso, method, nowIso, id],
  });
  return result.rowsAffected > 0;
}

export async function markFulfilled(id: string, nowIso = new Date().toISOString()): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `UPDATE payments SET fulfilled_at = ?, updated_at = ? WHERE id = ? AND fulfilled_at IS NULL`,
    args: [nowIso, nowIso, id],
  });
}

/** Retire unpaid checkouts of a thing (replaced by a new one, or the request ended). */
export async function retirePending(purpose: PaymentPurpose, refId: string, status: 'expired' | 'cancelled', exceptId?: string, createdBefore?: string): Promise<PaymentRecord[]> {
  await migrate();
  const now = new Date().toISOString();
  // `createdBefore`: only older attempts, so two checkouts started at once never close each other.
  const pending = (await listPaymentsFor(purpose, refId))
    .filter((p) => p.status === 'pending' && p.id !== exceptId && (!createdBefore || p.createdAt < createdBefore));
  if (pending.length === 0) return [];
  await getClient().execute({
    sql: `UPDATE payments SET status = ?, updated_at = ? WHERE id IN (${pending.map(() => '?').join(',')}) AND status = 'pending'`,
    args: [status, now, ...pending.map((p) => p.id)],
  });
  return pending;
}

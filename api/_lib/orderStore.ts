// Orders, their payment attempts and entitlements (src/types/commerce.ts).
// Every status change is a conditional UPDATE on the expected status, so two
// admins, two tabs or a webhook and a poll settle an order once. Portfolio
// Review orders are mirrored from portfolio_reviews (syncReviewOrders) and
// mentoring bookings with a plan from bookings (syncBookingOrders): those flows
// stay the owner of their payment and delivery; only digital_delivery orders
// are written here.
import { getClient, migrate } from './turso.js';
import {
  BOOKING_ORDER_PREFIX, ORDER_CANCELLABLE_STATUSES, ORDER_HOLDING_STATUSES, ORDER_UPLOAD_STATUSES, orderPaymentDeadline,
} from '../../src/lib/orders.js';
import type {
  AdminOrder, Entitlement, Order, OrderDetail, OrderDetails, OrderPayment, OrderSnapshot, OrderStatus,
  PaymentMethodChoice, Product,
} from '../../src/types/commerce.js';

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
function parseJson<T>(v: unknown, fallback: T): T {
  if (typeof v !== 'string') return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
}
const inList = (values: readonly string[]) => values.map((v) => `'${v}'`).join(',');

function toOrder(row: Row): Order {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    productId: row.product_id as string,
    variantKey: (row.variant_key as string) ?? '',
    offer: row.offer as Order['offer'],
    fulfillment: row.fulfillment as Order['fulfillment'],
    snapshot: parseJson<OrderSnapshot>(row.snapshot, { productName: '', variantLabel: null, price: 0, preorder: false, deliveryDate: null }),
    amount: Number(row.amount),
    status: row.status as OrderStatus,
    refType: str(row.ref_type) as Order['refType'],
    refId: str(row.ref_id),
    source: str(row.source),
    details: parseJson<OrderDetails>(row.details, {}),
    expiresAt: str(row.expires_at),
    rejectReason: str(row.reject_reason),
    paidAt: str(row.paid_at),
    fulfilledAt: str(row.fulfilled_at),
    cancelledAt: str(row.cancelled_at),
    refundedAt: str(row.refunded_at),
    refundNote: str(row.refund_note),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function toPayment(row: Row): OrderPayment {
  return {
    id: row.id as string,
    provider: row.provider as OrderPayment['provider'],
    status: row.status as string,
    amount: Number(row.amount),
    method: parseJson<PaymentMethodChoice | null>(row.method, null),
    sender: str(row.sender),
    hasProof: !!row.proof_path,
    proofType: str(row.proof_type),
    submittedAt: str(row.submitted_at),
    reviewedAt: str(row.reviewed_at),
    rejectReason: str(row.reject_reason),
    createdAt: row.created_at as string,
  };
}

// ---------------------------------------------------------------------------
// Lazy upkeep: expiry and the Portfolio Review mirror run before reads.

let lastSweepAt = 0;
const SWEEP_INTERVAL_MS = 60_000;

/** Unpaid orders past their window → expired (frees the one-per-user slot). Throttled; pass a time to force it. */
export async function expireUnpaidOrders(nowIso?: string): Promise<void> {
  await migrate();
  if (nowIso === undefined) {
    if (Date.now() - lastSweepAt < SWEEP_INTERVAL_MS) return;
    lastSweepAt = Date.now();
    nowIso = new Date().toISOString();
  }
  await getClient().execute({
    sql: `UPDATE orders SET status = 'expired', active_key = NULL, updated_at = ?
          WHERE fulfillment = 'digital_delivery' AND status IN (${inList(ORDER_UPLOAD_STATUSES)}) AND expires_at IS NOT NULL AND expires_at < ?`,
    args: [nowIso, nowIso],
  });
}

const REVIEW_ORDER_STATUS = `CASE r.status
  WHEN 'awaiting_payment' THEN 'awaiting_payment'
  WHEN 'payment_submitted' THEN 'payment_submitted'
  WHEN 'payment_rejected' THEN 'payment_rejected'
  WHEN 'closed' THEN 'fulfilled'
  WHEN 'expired' THEN 'expired'
  WHEN 'cancelled' THEN 'cancelled'
  ELSE 'paid' END`;

/**
 * Mirrors portfolio_reviews into orders (one order per review, `ref_type`
 * 'portfolio_review'), so the buyer's Pesanan list and the admin's order list
 * show reviews too. Idempotent; creates rows for reviews made before orders existed.
 */
export async function syncReviewOrders(userId?: string): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `INSERT INTO orders
            (id, user_id, product_id, variant_key, offer, fulfillment, snapshot, amount, status, active_key, ref_type, ref_id,
             source, details, expires_at, reject_reason, paid_at, fulfilled_at, cancelled_at, created_at, updated_at)
          SELECT
            'ord_' || substr(r.id, 4), r.mentee_user_id, 'portfolio-review', r.project_id, 'portfolio_review', 'portfolio_review',
            json_object('productName', 'Review Portfolio', 'variantLabel', json_extract(r.snapshot, '$.projectTitle'),
                        'price', r.price, 'preorder', json('false'), 'deliveryDate', NULL),
            r.price, ${REVIEW_ORDER_STATUS}, NULL, 'portfolio_review', r.id,
            r.source, '{}',
            CASE r.status
              WHEN 'awaiting_payment' THEN strftime('%Y-%m-%dT%H:%M:%fZ', r.created_at, '+48 hours')
              WHEN 'payment_rejected' THEN strftime('%Y-%m-%dT%H:%M:%fZ', r.payment_reviewed_at, '+48 hours')
              ELSE NULL END,
            CASE WHEN r.status = 'payment_rejected' THEN r.payment_reject_reason ELSE NULL END,
            CASE WHEN r.status IN ('submitted','in_review','reviewed','revision_submitted','closed') THEN COALESCE(r.payment_reviewed_at, r.submitted_at) ELSE NULL END,
            r.closed_at,
            CASE WHEN r.status = 'cancelled' THEN r.updated_at ELSE NULL END,
            r.created_at, r.updated_at
          FROM portfolio_reviews r
          WHERE (? IS NULL OR r.mentee_user_id = ?)
          ON CONFLICT(ref_type, ref_id) WHERE ref_id IS NOT NULL DO UPDATE SET
            status = excluded.status, amount = excluded.amount, snapshot = excluded.snapshot, expires_at = excluded.expires_at,
            reject_reason = excluded.reject_reason, paid_at = excluded.paid_at, fulfilled_at = excluded.fulfilled_at,
            cancelled_at = excluded.cancelled_at, updated_at = excluded.updated_at
          WHERE orders.updated_at <> excluded.updated_at OR orders.status <> excluded.status`,
    args: [userId ?? null, userId ?? null],
  });
}

/**
 * Mirrors mentoring bookings made for a plan (`bookings.product_id`, signed-in
 * mentee) into orders, `ref_type` 'booking'. Name and price are frozen from the
 * product on the first sync; later syncs only follow the booking status.
 * booked = payment_submitted (waiting for the mentor), confirmed = paid,
 * completed = fulfilled, canceled = cancelled.
 */
export async function syncBookingOrders(userId?: string): Promise<void> {
  await migrate();
  await getClient().batch([{
    sql: `INSERT INTO orders
            (id, user_id, product_id, variant_key, offer, fulfillment, snapshot, amount, status, active_key, ref_type, ref_id,
             source, details, expires_at, reject_reason, paid_at, fulfilled_at, cancelled_at, created_at, updated_at)
          SELECT
            '${BOOKING_ORDER_PREFIX}' || b.id, b.mentee_user_id, b.product_id, '', p.offer, 'mentoring_booking',
            json_object('productName', p.name, 'variantLabel', NULL, 'price', p.price, 'preorder', json('false'), 'deliveryDate', NULL),
            p.price, ${BOOKING_ORDER_STATUS}, NULL, 'booking', b.id,
            'mentoring_booking', '{}', NULL, NULL,
            CASE WHEN b.status IN ('confirmed','completed') THEN b.updated_at ELSE NULL END,
            CASE WHEN b.status = 'completed' THEN b.updated_at ELSE NULL END,
            CASE WHEN b.status = 'canceled' THEN b.updated_at ELSE NULL END,
            b.created_at, b.updated_at
          FROM bookings b JOIN products p ON p.id = b.product_id
          WHERE b.product_id IS NOT NULL AND b.mentee_user_id IS NOT NULL AND (? IS NULL OR b.mentee_user_id = ?)
          ON CONFLICT(ref_type, ref_id) WHERE ref_id IS NOT NULL DO UPDATE SET
            status = excluded.status, paid_at = COALESCE(orders.paid_at, excluded.paid_at),
            fulfilled_at = COALESCE(orders.fulfilled_at, excluded.fulfilled_at),
            cancelled_at = excluded.cancelled_at, updated_at = excluded.updated_at,
            -- An admin may change the plan: follow it, and re-freeze name/price only then.
            product_id = excluded.product_id, offer = excluded.offer,
            snapshot = CASE WHEN orders.product_id <> excluded.product_id THEN excluded.snapshot ELSE orders.snapshot END,
            amount = CASE WHEN orders.product_id <> excluded.product_id THEN excluded.amount ELSE orders.amount END
          WHERE orders.updated_at <> excluded.updated_at OR orders.status <> excluded.status OR orders.product_id <> excluded.product_id`,
    args: [userId ?? null, userId ?? null],
  }, {
    // A booking whose plan was cleared is no longer a purchase: drop its mirror.
    sql: `DELETE FROM orders WHERE ref_type = 'booking'
            AND ref_id IN (SELECT id FROM bookings WHERE product_id IS NULL AND (? IS NULL OR mentee_user_id = ?))`,
    args: [userId ?? null, userId ?? null],
  }], 'write');
}

const BOOKING_ORDER_STATUS = `CASE b.status
  WHEN 'booked' THEN 'payment_submitted'
  WHEN 'confirmed' THEN 'paid'
  WHEN 'completed' THEN 'fulfilled'
  ELSE 'cancelled' END`;

// The mirror upserts are write transactions (and the admin one scans every
// review and booking), so they run only when a source row changed since this
// instance last synced that scope. The check is one read: row count + latest
// updated_at of reviews and bookings (a cleared plan also bumps updated_at).
const mirrorSignatures = new Map<string, string>();

async function mirrorSignature(userId?: string): Promise<string> {
  const args = [userId ?? null, userId ?? null];
  const [reviews, bookings] = await getClient().batch([
    { sql: 'SELECT COUNT(*) AS n, MAX(updated_at) AS at FROM portfolio_reviews WHERE (? IS NULL OR mentee_user_id = ?)', args },
    { sql: 'SELECT COUNT(*) AS n, MAX(updated_at) AS at FROM bookings WHERE (? IS NULL OR mentee_user_id = ?)', args },
  ], 'read');
  const part = (r: { rows: unknown[] }) => {
    const row = r.rows[0] as Row | undefined;
    return `${Number(row?.n ?? 0)}@${str(row?.at) ?? ''}`;
  };
  return `${part(reviews)}|${part(bookings)}`;
}

/** Mirrors reviews and plan bookings into orders when anything changed (see above); `force` always syncs. */
export async function syncMirroredOrders(userId?: string, opts: { force?: boolean } = {}): Promise<void> {
  await migrate();
  const key = userId ?? '*';
  const signature = await mirrorSignature(userId);
  if (!opts.force && mirrorSignatures.get(key) === signature) return;
  await syncReviewOrders(userId);
  await syncBookingOrders(userId);
  mirrorSignatures.set(key, signature);
}

// ---------------------------------------------------------------------------
// Create and read

export interface CreateOrderInput {
  id: string;
  userId: string;
  product: Product;
  variantKey: string;
  amount: number;
  snapshot: OrderSnapshot;
  activeKey: string | null;
  source: string | null;
  details: OrderDetails;
  nowIso?: string;
}

export type CreateOrderResult = { ok: true; order: Order } | { ok: false; reason: 'active_exists' };

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  await migrate();
  const now = input.nowIso ?? new Date().toISOString();
  try {
    await getClient().execute({
      sql: `INSERT INTO orders
              (id, user_id, product_id, variant_key, offer, fulfillment, snapshot, amount, status, active_key,
               source, details, expires_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_payment', ?, ?, ?, ?, ?, ?)`,
      args: [
        input.id, input.userId, input.product.id, input.variantKey, input.product.offer, input.product.fulfillment,
        JSON.stringify(input.snapshot), input.amount, input.activeKey, input.source, JSON.stringify(input.details),
        orderPaymentDeadline(now), now, now,
      ],
    });
  } catch (err) {
    if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) return { ok: false, reason: 'active_exists' };
    throw err;
  }
  return { ok: true, order: (await readOrder(input.id))! };
}

export async function readOrder(id: string): Promise<Order | null> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT * FROM orders WHERE id = ?', args: [id] });
  const row = result.rows[0] as Row | undefined;
  return row ? toOrder(row) : null;
}

async function listPayments(orderId: string): Promise<OrderPayment[]> {
  const result = await getClient().execute({
    sql: `SELECT * FROM payments WHERE purpose = 'order' AND ref_id = ? ORDER BY created_at DESC`,
    args: [orderId],
  });
  return result.rows.map((r) => toPayment(r as Row));
}

/** The order with its payment attempts; null when it isn't this user's (admins pass userId null). */
export async function readOrderDetail(id: string, userId: string | null): Promise<OrderDetail | null> {
  await expireUnpaidOrders();
  const order = await readOrder(id);
  if (!order || (userId !== null && order.userId !== userId)) return null;
  return { ...order, payments: await listPayments(id) };
}

/** The buyer's Pesanan list, newest first (Portfolio Review orders included). */
export async function listOrdersForUser(userId: string): Promise<Order[]> {
  await expireUnpaidOrders();
  await syncMirroredOrders(userId);
  const result = await getClient().execute({
    sql: 'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    args: [userId],
  });
  return result.rows.map((r) => toOrder(r as Row));
}

/** The buyer's order of a product that still counts (active or paid), for the product page. */
export async function readHoldingOrder(userId: string, productId: string): Promise<Order | null> {
  await expireUnpaidOrders();
  const result = await getClient().execute({
    sql: `SELECT * FROM orders WHERE user_id = ? AND product_id = ? AND status IN (${inList(ORDER_HOLDING_STATUSES)})
          ORDER BY created_at DESC LIMIT 1`,
    args: [userId, productId],
  });
  const row = result.rows[0] as Row | undefined;
  return row ? toOrder(row) : null;
}

export async function listAdminOrders(filter: { productId?: string; status?: OrderStatus } = {}): Promise<AdminOrder[]> {
  await expireUnpaidOrders();
  await syncMirroredOrders();
  const where: string[] = [];
  const args: string[] = [];
  if (filter.productId) { where.push('o.product_id = ?'); args.push(filter.productId); }
  if (filter.status) { where.push('o.status = ?'); args.push(filter.status); }
  const result = await getClient().execute({
    sql: `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email
          FROM orders o LEFT JOIN users u ON u.id = o.user_id
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY o.created_at DESC LIMIT 500`,
    args,
  });
  const orders = result.rows.map((r) => r as Row);
  const ids = orders.map((o) => o.id as string);
  const latest = new Map<string, OrderPayment>();
  if (ids.length) {
    const pay = await getClient().execute({
      sql: `SELECT * FROM payments WHERE purpose = 'order' AND ref_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at ASC`,
      args: ids,
    });
    for (const p of pay.rows) latest.set((p as Row).ref_id as string, toPayment(p as Row));
  }
  return orders.map((row) => ({
    ...toOrder(row),
    buyerName: (row.buyer_name as string) ?? '',
    buyerEmail: (row.buyer_email as string) ?? '',
    latestPayment: latest.get(row.id as string) ?? null,
  }));
}

/** Where the proof file of an order's payment is (owner or admin only; checked by the caller). */
export async function readPaymentProofRef(orderId: string, paymentId: string): Promise<{ path: string; contentType: string; userId: string } | null> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT p.proof_path, p.proof_type, o.user_id FROM payments p JOIN orders o ON o.id = p.ref_id
          WHERE p.purpose = 'order' AND p.ref_id = ? AND p.id = ? AND p.proof_path IS NOT NULL`,
    args: [orderId, paymentId],
  });
  const row = result.rows[0] as Row | undefined;
  return row ? { path: row.proof_path as string, contentType: row.proof_type as string, userId: row.user_id as string } : null;
}

// ---------------------------------------------------------------------------
// Payment: manual transfer (proof upload + admin check)

export interface ManualPaymentInput {
  paymentId: string;
  proofPath: string;
  proofType: string;
  sender: string;
  method: PaymentMethodChoice;
  nowIso?: string;
}

/** Proof uploaded: order → payment_submitted and a new manual payment attempt. Null when the order can't take a proof now. */
export async function submitManualPayment(orderId: string, userId: string, input: ManualPaymentInput): Promise<OrderDetail | null> {
  await migrate();
  const now = input.nowIso ?? new Date().toISOString();
  const [update] = await getClient().batch([
    {
      sql: `UPDATE orders SET status = 'payment_submitted', reject_reason = NULL, updated_at = ?
            WHERE id = ? AND user_id = ? AND fulfillment = 'digital_delivery'
              AND status IN (${inList(ORDER_UPLOAD_STATUSES)}) AND (expires_at IS NULL OR expires_at > ?)`,
      args: [now, orderId, userId, now],
    },
    {
      // Only when the UPDATE above won (same updated_at marker).
      sql: `INSERT INTO payments
              (id, user_id, purpose, ref_id, amount, status, provider, expires_at, proof_path, proof_type, sender, method,
               submitted_at, created_at, updated_at)
            SELECT ?, o.user_id, 'order', o.id, o.amount, 'submitted', 'manual_transfer', COALESCE(o.expires_at, ?), ?, ?, ?, ?, ?, ?, ?
            FROM orders o WHERE o.id = ? AND o.status = 'payment_submitted' AND o.updated_at = ?`,
      args: [input.paymentId, now, input.proofPath, input.proofType, input.sender, JSON.stringify(input.method), now, now, now, orderId, now],
    },
  ], 'write');
  if (update.rowsAffected === 0) return null;
  return readOrderDetail(orderId, userId);
}

/** Admin confirms the latest submitted proof: order → paid, entitlement granted. False when it already changed. */
export async function confirmOrderPayment(orderId: string, adminId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const [update] = await getClient().batch([
    {
      sql: `UPDATE orders SET status = 'paid', paid_at = ?, expires_at = NULL, updated_at = ?
            WHERE id = ? AND status = 'payment_submitted' AND fulfillment = 'digital_delivery'`,
      args: [nowIso, nowIso, orderId],
    },
    {
      sql: `UPDATE payments SET status = 'paid', paid_at = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
            WHERE purpose = 'order' AND ref_id = ? AND status = 'submitted'
              AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid' AND paid_at = ?)`,
      args: [nowIso, adminId, nowIso, nowIso, orderId, orderId, nowIso],
    },
    {
      sql: `INSERT OR IGNORE INTO entitlements (id, user_id, kind, order_id, granted_at)
            SELECT 'ent_' || substr(o.id, 5), o.user_id, 'product:' || o.product_id, o.id, ?
            FROM orders o WHERE o.id = ? AND o.status = 'paid' AND o.paid_at = ?`,
      args: [nowIso, orderId, nowIso],
    },
  ], 'write');
  return update.rowsAffected > 0;
}

/** Admin rejects the latest proof; the buyer gets a new 48h window to upload another. */
export async function rejectOrderPayment(orderId: string, adminId: string, reason: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const [update] = await getClient().batch([
    {
      sql: `UPDATE orders SET status = 'payment_rejected', reject_reason = ?, expires_at = ?, updated_at = ?
            WHERE id = ? AND status = 'payment_submitted' AND fulfillment = 'digital_delivery'`,
      args: [reason, orderPaymentDeadline(nowIso), nowIso, orderId],
    },
    {
      sql: `UPDATE payments SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, reject_reason = ?, updated_at = ?
            WHERE purpose = 'order' AND ref_id = ? AND status = 'submitted'
              AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'payment_rejected' AND updated_at = ?)`,
      args: [adminId, nowIso, reason, nowIso, orderId, orderId, nowIso],
    },
  ], 'write');
  return update.rowsAffected > 0;
}

/** The buyer cancels before an admin confirmed the payment. A proof already sent stays on record for the refund. */
export async function cancelOrder(orderId: string, userId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE orders SET status = 'cancelled', active_key = NULL, cancelled_at = ?, expires_at = NULL, updated_at = ?
          WHERE id = ? AND user_id = ? AND fulfillment = 'digital_delivery' AND status IN (${inList(ORDER_CANCELLABLE_STATUSES)})`,
    args: [nowIso, nowIso, orderId, userId],
  });
  return result.rowsAffected > 0;
}

/** Admin records a refund made by hand (bank transfer back). Revokes what the order gave. */
export async function refundOrder(orderId: string, note: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const [update] = await getClient().batch([
    {
      sql: `UPDATE orders SET status = 'refunded', active_key = NULL, refunded_at = ?, refund_note = ?, expires_at = NULL, updated_at = ?
            WHERE id = ? AND fulfillment = 'digital_delivery' AND status IN ('payment_submitted','paid','fulfilled','cancelled')
              -- A cancelled order is refundable only when money may have been sent (a proof or a payment exists).
              AND (status <> 'cancelled' OR EXISTS (
                SELECT 1 FROM payments p WHERE p.purpose = 'order' AND p.ref_id = orders.id
                  AND (p.submitted_at IS NOT NULL OR p.paid_at IS NOT NULL)))`,
      args: [nowIso, note, nowIso, orderId],
    },
    {
      sql: `UPDATE entitlements SET revoked_at = ? WHERE order_id = ? AND revoked_at IS NULL
              AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'refunded' AND refunded_at = ?)`,
      args: [nowIso, orderId, orderId, nowIso],
    },
    {
      // The money that came in (confirmed, or a proof still waiting) went back: reports see it as refunded.
      sql: `UPDATE payments SET status = 'refunded', updated_at = ?
            WHERE purpose = 'order' AND ref_id = ? AND status IN ('paid','submitted')
              AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'refunded' AND refunded_at = ?)`,
      args: [nowIso, orderId, orderId, nowIso],
    },
  ], 'write');
  return update.rowsAffected > 0;
}

/** Admin delivered a digital product (link sent by email): paid → fulfilled. */
export async function markOrderFulfilled(orderId: string, nowIso = new Date().toISOString()): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE orders SET status = 'fulfilled', fulfilled_at = ?, updated_at = ?
          WHERE id = ? AND status = 'paid' AND fulfillment = 'digital_delivery'`,
    args: [nowIso, nowIso, orderId],
  });
  return result.rowsAffected > 0;
}

/** Undo markOrderFulfilled when the delivery email could not be sent (only that same mark). */
export async function revertOrderFulfilled(orderId: string, fulfilledAt: string): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `UPDATE orders SET status = 'paid', fulfilled_at = NULL, updated_at = ?
          WHERE id = ? AND status = 'fulfilled' AND fulfilled_at = ?`,
    args: [new Date().toISOString(), orderId, fulfilledAt],
  });
}

export async function listEntitlements(userId: string): Promise<Entitlement[]> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT * FROM entitlements WHERE user_id = ? AND revoked_at IS NULL ORDER BY granted_at DESC',
    args: [userId],
  });
  return result.rows.map((r) => {
    const row = r as Row;
    return {
      id: row.id as string, userId: row.user_id as string, kind: row.kind as string, orderId: row.order_id as string,
      grantedAt: row.granted_at as string, usedAt: str(row.used_at), revokedAt: str(row.revoked_at),
    };
  });
}

/** Who to email about an order and what it is (service emails). */
export async function readOrderNotifyContext(orderId: string): Promise<{ order: Order; buyer: { userId: string; email: string; name: string } | null } | null> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT o.*, u.email AS buyer_email, u.name AS buyer_name FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?',
    args: [orderId],
  });
  const row = result.rows[0] as Row | undefined;
  if (!row) return null;
  return {
    order: toOrder(row),
    buyer: row.buyer_email ? { userId: row.user_id as string, email: row.buyer_email as string, name: (row.buyer_name as string) ?? '' } : null,
  };
}

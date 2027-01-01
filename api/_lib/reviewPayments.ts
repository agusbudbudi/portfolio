// Online payment of a Portfolio Review through Mayar: open a checkout, then
// settle it once the gateway says it is paid. Settling is reached from the
// webhook and from the learner's status poll; both verify with the gateway
// (the webhook is unsigned) and both are safe to run twice.
import {
  canReuseCheckout, checkoutWindowOpen, isSettled, newPaymentId, PAYMENT_CHECK_INTERVAL_MS,
} from '../../src/lib/onlinePayment.js';
import { paymentDeadline, PAID_REVIEW_STATUSES, PAYMENT_UPLOAD_STATUSES } from '../../src/lib/portfolioReview.js';
import type { OnlineCheckout, ReviewPaymentChoice } from '../../src/types/portfolioReview.js';
import { closePaymentRequest, createPaymentRequest, readPaymentRequest } from './mayar.js';
import {
  claimCheck, insertPayment, listPaymentsFor, markFulfilled, markPaid, readPayment, retirePending, type PaymentRecord,
} from './paymentStore.js';
import { confirmOnlinePayment, readPurchaseFacts, readReviewForViewer, readReviewPaymentContext } from './portfolioReviewStore.js';
import { notifyReview } from './portfolioReviewEmail.js';
import { captureServerEvent } from './analytics.js';

const PROVIDER = 'mayar';
const PURPOSE = 'portfolio_review' as const;

/** The request's own payment window: 48h from creation, or from the proof rejection. */
function reviewDeadline(ctx: { status: string; createdAt: string; paymentReviewedAt: string | null }): string {
  return paymentDeadline(ctx.status === 'payment_rejected' && ctx.paymentReviewedAt ? ctx.paymentReviewedAt : ctx.createdAt);
}

export type CheckoutResult =
  | { ok: true; checkout: OnlineCheckout }
  | { ok: false; error: 'not_found' | 'invalid_status' | 'window_closed' };

/**
 * A checkout link for the learner's review: the open one when it is still
 * good for the same price, else a new Mayar payment request that expires with
 * the request's payment window. Older unpaid links are closed.
 */
export async function startReviewCheckout(reviewId: string, userId: string, origin: string, nowMs = Date.now()): Promise<CheckoutResult> {
  const ctx = await readReviewPaymentContext(reviewId);
  if (!ctx || ctx.menteeUserId !== userId) return { ok: false, error: 'not_found' };
  if (!PAYMENT_UPLOAD_STATUSES.includes(ctx.status)) return { ok: false, error: 'invalid_status' };
  const deadline = reviewDeadline(ctx);
  if (!checkoutWindowOpen(deadline, nowMs)) return { ok: false, error: 'window_closed' };

  const existing = (await listPaymentsFor(PURPOSE, reviewId)).find((p) => canReuseCheckout(p, ctx.price, nowMs));
  if (existing) return { ok: true, checkout: { url: existing.checkoutUrl!, expiresAt: existing.expiresAt } };

  const id = newPaymentId();
  const created = await createPaymentRequest({
    name: ctx.menteeName || 'Mentee Mentor.QA',
    email: ctx.menteeEmail,
    amount: ctx.price,
    description: `Review Portfolio ${ctx.product} (${reviewId})`,
    redirectUrl: `${origin}/dashboard/reviews/${reviewId}?bayar=selesai`,
    expiredAt: deadline,
    extraData: { paymentId: id, reviewId },
  });
  const payment = await insertPayment({
    id, userId, purpose: PURPOSE, refId: reviewId, amount: ctx.price, provider: PROVIDER,
    providerPaymentId: created.id, providerTxId: created.transactionId, checkoutUrl: created.url, expiresAt: deadline,
  });
  const retired = await retirePending(PURPOSE, reviewId, 'cancelled', payment.id, payment.createdAt);
  await Promise.all(retired.filter((p) => p.providerPaymentId).map((p) => closePaymentRequest(p.providerPaymentId!)));
  // A checkout started at the same moment (double click, two tabs) may be newer: hand out the newest open one.
  const newest = (await listPaymentsFor(PURPOSE, reviewId)).find((p) => canReuseCheckout(p, ctx.price, nowMs)) ?? payment;
  return { ok: true, checkout: { url: newest.checkoutUrl!, expiresAt: newest.expiresAt } };
}

/** The open checkout the learner can still pay (detail page), or null. */
export async function openReviewCheckout(reviewId: string, nowMs = Date.now()): Promise<OnlineCheckout | null> {
  const open = (await listPaymentsFor(PURPOSE, reviewId)).find((p) => p.status === 'pending' && p.checkoutUrl && Date.parse(p.expiresAt) > nowMs);
  return open ? { url: open.checkoutUrl!, expiresAt: open.expiresAt } : null;
}

/** Close unpaid checkouts when the request ends another way (cancel, proof uploaded). */
export async function retireReviewCheckouts(reviewId: string): Promise<void> {
  const retired = await retirePending(PURPOSE, reviewId, 'cancelled');
  await Promise.all(retired.filter((p) => p.providerPaymentId).map((p) => closePaymentRequest(p.providerPaymentId!)));
}

export type SettleOutcome = 'fulfilled' | 'already_fulfilled' | 'needs_refund' | 'unpaid';

/**
 * Settle a payment the gateway confirmed: mark it paid, then move the review
 * to the mentor's queue and email both sides. Idempotent: a second run (the
 * webhook after the poll, a retry) changes nothing and sends nothing.
 */
export async function settleReviewPayment(payment: PaymentRecord, method: string | null): Promise<SettleOutcome> {
  await markPaid(payment.id, method);
  const fresh = (await readPayment(payment.id))!;
  if (fresh.fulfilledAt) return 'already_fulfilled';

  const choice: ReviewPaymentChoice = { id: fresh.id, kind: 'online', name: fresh.paymentMethod ?? 'Pembayaran online' };
  if (await confirmOnlinePayment(fresh.refId, choice)) {
    await markFulfilled(fresh.id);
    await notifyReview('payment_confirmed', fresh.refId);
    // Server-side purchase event, once: only the run that moved the review gets here.
    const facts = await readPurchaseFacts(fresh.refId).catch(() => null);
    if (facts) {
      await captureServerEvent({
        event: 'purchase_confirmed',
        distinctId: facts.menteeUserId,
        properties: { offer: 'portfolio_review', amount: facts.price, currency: 'IDR', project_id: facts.projectId, channel: 'online' },
      });
    }
    return 'fulfilled';
  }
  // Already moved on by this very payment (a run that stopped before markFulfilled)?
  const review = await readReviewForViewer(fresh.refId, { userId: fresh.userId, isAdmin: false, mentorId: null });
  if (review && PAID_REVIEW_STATUSES.includes(review.status) && review.paymentMethod?.id === fresh.id) {
    await markFulfilled(fresh.id);
    return 'already_fulfilled';
  }
  console.error('online payment paid but review not fulfilled: refund by hand', { paymentId: fresh.id, reviewId: fresh.refId, status: review?.status });
  return 'needs_refund';
}

/**
 * Ask the gateway about one payment and settle it when paid. Throttled per
 * payment unless `force` (the webhook: Mayar told us something happened).
 */
export async function checkReviewPayment(payment: PaymentRecord, opts: { force?: boolean; method?: string | null } = {}): Promise<SettleOutcome> {
  if (payment.purpose !== PURPOSE) throw new Error(`checkReviewPayment: payment ${payment.id} is for ${payment.purpose}, not a review`);
  if (payment.status === 'paid' && payment.fulfilledAt) return 'already_fulfilled';
  if (!payment.providerPaymentId) return 'unpaid';
  if (!opts.force && !(await claimCheck(payment.id, PAYMENT_CHECK_INTERVAL_MS))) return 'unpaid';
  const state = await readPaymentRequest(payment.providerPaymentId);
  if (!isSettled(state, payment.amount)) return 'unpaid';
  return settleReviewPayment(payment, opts.method ?? null);
}

/** The learner's poll after returning from the checkout: check every unsettled payment of the review. */
export async function syncReviewPayments(reviewId: string): Promise<SettleOutcome> {
  const payments = (await listPaymentsFor(PURPOSE, reviewId)).filter((p) => !p.fulfilledAt && p.providerPaymentId);
  let outcome: SettleOutcome = 'unpaid';
  for (const p of payments) {
    const r = await checkReviewPayment(p);
    if (r !== 'unpaid') outcome = r;
    if (r === 'fulfilled' || r === 'already_fulfilled') break;
  }
  return outcome;
}

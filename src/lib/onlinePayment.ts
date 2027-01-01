// Pure rules for online payments through the gateway (Mayar), shared by the
// API and the dashboard. Gateway client: api/_lib/mayar.ts.
// Portfolio Review pays online through purpose 'portfolio_review'; every other
// product goes through an order (purpose 'order', ref_id = order id), which also
// holds manual transfer attempts (provider 'manual_transfer').

export type PaymentPurpose = 'portfolio_review' | 'order';
/** Online: pending → paid | expired | cancelled. Manual transfer: submitted → paid | rejected (or cancelled). */
/** `refunded`: an order payment whose money went back (manual refund recorded by the admin). */
export type PaymentStatus = 'pending' | 'submitted' | 'paid' | 'rejected' | 'expired' | 'cancelled' | 'refunded';

export const PAYMENT_ID_PATTERN = /^pay_[a-z0-9]{16}$/;
const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newPaymentId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return `pay_${Array.from(random(16), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')}`;
}

/** A checkout link this close to its expiry isn't handed out again: a new one is made. */
export const CHECKOUT_REUSE_MARGIN_MS = 10 * 60 * 1000;
/** Shortest checkout worth creating: less than this before the request expires and the learner can't finish paying. */
export const CHECKOUT_MIN_WINDOW_MS = 15 * 60 * 1000;
/** Status checks against the gateway per payment (its rate limit is 50/min per key). */
export const PAYMENT_CHECK_INTERVAL_MS = 5_000;

/** Checkout of this payment can still be handed to the learner. */
export function canReuseCheckout(payment: { status: PaymentStatus; amount: number; expiresAt: string; checkoutUrl: string | null }, amount: number, nowMs: number): boolean {
  return payment.status === 'pending'
    && payment.amount === amount
    && !!payment.checkoutUrl
    && Date.parse(payment.expiresAt) - nowMs > CHECKOUT_REUSE_MARGIN_MS;
}

/** Enough time before `deadlineIso` (the request's payment window) to open a checkout. */
export function checkoutWindowOpen(deadlineIso: string, nowMs: number): boolean {
  return Date.parse(deadlineIso) - nowMs >= CHECKOUT_MIN_WINDOW_MS;
}

/**
 * Ids a Mayar webhook may carry for our payment request. Docs don't state
 * which one equals the create response's `id` / `transactionId`, so every
 * candidate is matched; the payment is then verified through the API anyway.
 */
export function webhookCandidateIds(payload: unknown): string[] {
  const p = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>;
  const data = (typeof p.data === 'object' && p.data !== null ? p.data : {}) as Record<string, unknown>;
  const keys = ['id', 'transactionId', 'paymentLinkTransactionId', 'paymentLinkId', 'productId'];
  const ids = keys.map((k) => data[k]).filter((v): v is string => typeof v === 'string' && /^[A-Za-z0-9-]{6,64}$/.test(v));
  return [...new Set(ids)];
}

export function webhookEvent(payload: unknown): string {
  const p = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>;
  return typeof p.event === 'string' ? p.event : '';
}

/** Payment channel Mayar reports in a webhook ("QRIS", "va/bca", …), tidied for display. */
export function webhookPaymentMethod(payload: unknown): string | null {
  const p = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>;
  const data = (typeof p.data === 'object' && p.data !== null ? p.data : {}) as Record<string, unknown>;
  return paymentMethodLabel(data.paymentMethod);
}

export function paymentMethodLabel(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const value = raw.trim().slice(0, 40);
  const [group, name] = value.toLowerCase().split('/');
  if (group === 'va' && name) return `${name.toUpperCase()} Virtual Account`;
  if (group === 'ewallet' && name) return name.charAt(0).toUpperCase() + name.slice(1);
  if (group === 'outlet' && name) return name.charAt(0).toUpperCase() + name.slice(1);
  if (value.toLowerCase() === 'qris') return 'QRIS';
  return value;
}

/** What the gateway says about a payment request, reduced to what we act on. */
export interface GatewayPaymentState {
  paid: boolean;
  closed: boolean;
  amount: number | null;
}

/** Paid in full: status paid and the amount we asked for (never less). */
export function isSettled(state: GatewayPaymentState, expectedAmount: number): boolean {
  return state.paid && state.amount !== null && state.amount >= expectedAmount;
}

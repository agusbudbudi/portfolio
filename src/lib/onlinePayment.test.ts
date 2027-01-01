import { describe, expect, it } from 'vitest';
import {
  canReuseCheckout, CHECKOUT_MIN_WINDOW_MS, checkoutWindowOpen, isSettled, newPaymentId, PAYMENT_ID_PATTERN, paymentMethodLabel,
  webhookCandidateIds, webhookEvent, webhookPaymentMethod,
} from './onlinePayment';

const NOW = Date.parse('2026-12-27T10:00:00.000Z');
const inMinutes = (m: number) => new Date(NOW + m * 60_000).toISOString();

describe('payment ids', () => {
  it('mints ids the pattern accepts', () => {
    for (let i = 0; i < 20; i++) expect(newPaymentId()).toMatch(PAYMENT_ID_PATTERN);
  });
});

describe('checkout reuse', () => {
  const open = { status: 'pending' as const, amount: 79000, expiresAt: inMinutes(60), checkoutUrl: 'https://x.myr.id/pl/a' };

  it('reuses an open link for the same price', () => {
    expect(canReuseCheckout(open, 79000, NOW)).toBe(true);
  });

  it('makes a new link when the price changed, the link is near expiry, or it is no longer pending', () => {
    expect(canReuseCheckout(open, 49000, NOW)).toBe(false);
    expect(canReuseCheckout({ ...open, expiresAt: inMinutes(5) }, 79000, NOW)).toBe(false);
    expect(canReuseCheckout({ ...open, status: 'cancelled' }, 79000, NOW)).toBe(false);
    expect(canReuseCheckout({ ...open, checkoutUrl: null }, 79000, NOW)).toBe(false);
  });

  it('opens a checkout only with enough of the payment window left', () => {
    expect(checkoutWindowOpen(inMinutes(60), NOW)).toBe(true);
    expect(checkoutWindowOpen(new Date(NOW + CHECKOUT_MIN_WINDOW_MS).toISOString(), NOW)).toBe(true);
    expect(checkoutWindowOpen(inMinutes(10), NOW)).toBe(false);
    expect(checkoutWindowOpen(inMinutes(-1), NOW)).toBe(false);
  });
});

describe('webhook payload', () => {
  const payload = {
    event: 'payment.received',
    data: {
      id: 'c3d4e5f6-a7b8-4901', transactionId: 'c3d4e5f6-a7b8-4901', paymentLinkId: '7c9d2e1f-3a4b', productId: '7c9d2e1f-3a4b',
      status: 'SUCCESS', transactionStatus: 'paid', amount: 79000, paymentMethod: 'QRIS',
    },
  };

  it('collects every id that may point at our payment, once', () => {
    expect(webhookCandidateIds(payload)).toEqual(['c3d4e5f6-a7b8-4901', '7c9d2e1f-3a4b']);
  });

  it('ignores ids that are not plain tokens', () => {
    expect(webhookCandidateIds({ data: { id: "x' OR 1=1 --", transactionId: 12 } })).toEqual([]);
    expect(webhookCandidateIds(null)).toEqual([]);
  });

  it('reads the event and the channel', () => {
    expect(webhookEvent(payload)).toBe('payment.received');
    expect(webhookEvent({})).toBe('');
    expect(webhookPaymentMethod(payload)).toBe('QRIS');
  });

  it('tidies channel names for display', () => {
    expect(paymentMethodLabel('va/bni')).toBe('BNI Virtual Account');
    expect(paymentMethodLabel('ewallet/gopay')).toBe('Gopay');
    expect(paymentMethodLabel('outlet/alfamart')).toBe('Alfamart');
    expect(paymentMethodLabel('qris')).toBe('QRIS');
    expect(paymentMethodLabel(null)).toBeNull();
    expect(paymentMethodLabel('  ')).toBeNull();
  });
});

describe('settled', () => {
  it('needs status paid and the full amount', () => {
    expect(isSettled({ paid: true, closed: false, amount: 79000 }, 79000)).toBe(true);
    expect(isSettled({ paid: true, closed: false, amount: 49000 }, 79000)).toBe(false);
    expect(isSettled({ paid: true, closed: false, amount: null }, 79000)).toBe(false);
    expect(isSettled({ paid: false, closed: false, amount: 79000 }, 79000)).toBe(false);
  });
});

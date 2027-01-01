import { describe, expect, it } from 'vitest';
import {
  canTransitionOrder, isMirroredOrder, lowestPrice, orderActiveKey, orderCode, orderNextStep, orderPaymentDeadline, orderStatusLabel, productPrice, productSaleState,
} from './orders';
import { PRODUCT_SEED } from './productSeed';

const kit = PRODUCT_SEED.find((p) => p.id === 'interview-kit')!;

describe('order transitions', () => {
  it('follows the payment path and never leaves refunded', () => {
    expect(canTransitionOrder('awaiting_payment', 'payment_submitted')).toBe(true);
    expect(canTransitionOrder('payment_submitted', 'paid')).toBe(true);
    expect(canTransitionOrder('paid', 'awaiting_payment')).toBe(false);
    expect(canTransitionOrder('refunded', 'paid')).toBe(false);
    expect(canTransitionOrder('expired', 'paid')).toBe(true); // late money is never lost
  });
});

describe('sale state', () => {
  const active = { ...kit, status: 'active' as const };
  it('is a pre-order until preorderUntil, then open', () => {
    expect(productSaleState(active, Date.parse('2027-01-20T00:00:00Z'))).toBe('preorder');
    // 31 Jan 23:59 WIB is still pre-order; 1 Feb 00:00 WIB is a normal order.
    expect(productSaleState(active, Date.parse('2027-01-31T16:59:00Z'))).toBe('preorder');
    expect(productSaleState(active, Date.parse('2027-01-31T17:00:00Z'))).toBe('open');
  });
  it('respects drafts and the sale window', () => {
    expect(productSaleState(kit, Date.now())).toBe('draft');
    expect(productSaleState({ ...active, saleStartsAt: '2027-03-01T00:00:00Z' }, Date.parse('2027-02-01T00:00:00Z'))).toBe('upcoming');
    expect(productSaleState({ ...active, saleEndsAt: '2027-02-01T00:00:00Z' }, Date.parse('2027-02-02T00:00:00Z'))).toBe('closed');
  });
});

describe('prices and keys', () => {
  it('prices variants and the base product', () => {
    expect(productPrice(kit, '')).toBe(79000);
    const review = { price: 49000, variants: [{ key: 'splitbill', label: 'SplitBill', price: 49000 }, { key: 'ewallet', label: 'DompetKu', price: 79000 }] };
    expect(productPrice(review, 'ewallet')).toBe(79000);
    expect(productPrice(review, '')).toBeNull();
    expect(productPrice(review, 'ghost')).toBeNull();
    expect(lowestPrice(review)).toBe(49000);
  });
  it('holds one slot per buyer only for one-per-user products', () => {
    expect(orderActiveKey(kit, 'u1', '')).toBe('u1:interview-kit:');
    expect(orderActiveKey({ id: 'mentoring-single', maxPerUser: null }, 'u1', '')).toBeNull();
  });
  it('formats a short code and a 48h deadline', () => {
    expect(orderCode('ord_k2m9x4abcdef12')).toBe('MQA-K2M9X4');
    expect(orderCode('ord_bk_M20270105ab1')).toBe('M20270105AB1');
    expect(orderPaymentDeadline('2027-01-05T00:00:00.000Z')).toBe('2027-01-07T00:00:00.000Z');
  });
});

describe('next step', () => {
  it('names the pre-order delivery date once paid', () => {
    const step = orderNextStep({ status: 'paid', fulfillment: 'digital_delivery', expiresAt: null, snapshot: { productName: 'Kit', variantLabel: null, price: 79000, preorder: true, deliveryDate: '2027-02-01' } });
    expect(step).toEqual({ tone: 'waiting', text: expect.stringContaining('1 Februari 2027') });
  });
});

describe('mirrored mentoring bookings', () => {
  const snapshot = { productName: 'Mentoring 1 Sesi', variantLabel: null, price: 99000, preorder: false, deliveryDate: null };
  it('reads booked as waiting for the mentor, not as a proof check', () => {
    expect(orderStatusLabel({ status: 'payment_submitted', fulfillment: 'mentoring_booking' })).toBe('Menunggu konfirmasi');
    expect(orderStatusLabel({ status: 'payment_submitted', fulfillment: 'digital_delivery' })).toBe('Bukti sedang dicek');
    expect(orderNextStep({ status: 'fulfilled', fulfillment: 'mentoring_booking', expiresAt: null, snapshot }).text).toBe('Sesi mentoring selesai.');
    expect(isMirroredOrder({ fulfillment: 'mentoring_booking' })).toBe(true);
    expect(isMirroredOrder({ fulfillment: 'digital_delivery' })).toBe(false);
  });
});

describe('kit orders', () => {
  const snapshot = { productName: 'Kit', variantLabel: null, price: 79000, preorder: true, deliveryDate: '2027-02-01', hasKit: true };
  it('points paid kit orders to Kit Saya, on the delivery date for a pre-order', () => {
    expect(orderNextStep({ status: 'paid', fulfillment: 'digital_delivery', expiresAt: null, snapshot }).text).toContain('Kit Saya mulai 1 Februari 2027');
    expect(orderNextStep({ status: 'paid', fulfillment: 'digital_delivery', expiresAt: null, snapshot: { ...snapshot, preorder: false } }).text).toBe('Pembayaran dikonfirmasi. Kit sudah bisa dibuka di menu Kit Saya.');
    // Older orders without the flag keep the email wording.
    expect(orderNextStep({ status: 'paid', fulfillment: 'digital_delivery', expiresAt: null, snapshot: { ...snapshot, hasKit: undefined } }).text).toContain('Dikirim ke email');
  });
});


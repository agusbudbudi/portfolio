import { describe, expect, it } from 'vitest';
import { orderEmailMessage } from './orderEmailContent';
import type { Order } from '../../src/types/commerce';

const order: Order = {
  id: 'ord_k2m9x4abcdef12', userId: 'u1', productId: 'interview-kit', variantKey: '', offer: 'kit', fulfillment: 'digital_delivery',
  snapshot: { productName: 'QA Interview & Portfolio Kit', variantLabel: null, price: 79000, preorder: true, deliveryDate: '2027-02-01' },
  amount: 79000, status: 'paid', refType: null, refId: null, source: null, details: {}, expiresAt: '2027-01-07T00:00:00.000Z',
  rejectReason: 'Nominal <kurang>', paidAt: null, fulfilledAt: null, cancelledAt: null, refundedAt: null, refundNote: null,
  createdAt: '2027-01-05T00:00:00.000Z', updatedAt: '2027-01-05T00:00:00.000Z',
};

describe('orderEmailMessage', () => {
  it('names the pre-order delivery date on confirmation', () => {
    const m = orderEmailMessage('payment_confirmed', order);
    expect(m.bodyText).toContain('1 Februari 2027');
    expect(m.bodyHtml).toContain('MQA-K2M9X4');
    expect(m.cta).toBe('/dashboard/pesanan/ord_k2m9x4abcdef12');
  });

  it('escapes the reject reason', () => {
    const m = orderEmailMessage('payment_rejected', order);
    expect(m.bodyHtml).toContain('Nominal &lt;kurang&gt;');
    expect(m.bodyHtml).not.toContain('<kurang>');
  });

  it('links the delivery email to the product link', () => {
    expect(orderEmailMessage('delivered', order, { deliveryUrl: 'https://drive.example.com/kit' }).cta).toBe('https://drive.example.com/kit');
  });
});

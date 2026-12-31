import { describe, expect, it } from 'vitest';
import { validateProductEdit } from './productValidation';
import { PRODUCT_SEED } from './productSeed';

const kit = PRODUCT_SEED.find((p) => p.id === 'interview-kit')!;

describe('validateProductEdit', () => {
  it('accepts every seeded product as it is', () => {
    for (const p of PRODUCT_SEED) expect(validateProductEdit(p)).toMatchObject({ ok: true });
  });

  it('ignores fields admins cannot change', () => {
    const r = validateProductEdit({ ...kit, id: 'other', fulfillment: 'mentoring_booking' });
    expect(r.ok && 'id' in r.value).toBe(false);
  });

  it('rejects bad prices, dates and links', () => {
    const r = validateProductEdit({
      ...kit, price: 1.5, compareAtPrice: 1000, saleStartsAt: '2027-02-01T00:00:00Z', saleEndsAt: '2027-01-01T00:00:00Z',
      deliveryUrl: 'http://insecure', deliveryDate: '1 Feb',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps a sample only with both question and answer', () => {
    const r = validateProductEdit({ ...kit, content: { sample: { title: 'x', question: 'Q?', answer: [] } } });
    expect(r.ok).toBe(false);
  });

  it('trims lists and drops empty items', () => {
    const r = validateProductEdit({ ...kit, content: { includes: ['  satu ', '', 'dua'] } });
    expect(r.ok && r.value.content.includes).toEqual(['satu', 'dua']);
  });
});

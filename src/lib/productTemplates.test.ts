import { describe, expect, it } from 'vitest';
import { isCreatableProductType, newProduct } from './productTemplates';
import { validateProductEdit } from './productValidation';

describe('newProduct', () => {
  it('starts a digital product as a one-per-account draft', () => {
    const p = newProduct('digital', { name: 'Ebook Test Case', slug: 'ebook-test-case', price: 49000 }, '2027-01-05T00:00:00.000Z');
    expect(p).toMatchObject({ id: 'ebook-test-case', slug: 'ebook-test-case', status: 'draft', fulfillment: 'digital_delivery', offer: 'kit', maxPerUser: 1 });
    expect(validateProductEdit(p).ok).toBe(true);
  });

  it('starts a mentoring plan without a per-account limit', () => {
    const p = newProduct('mentoring', { name: 'Mock Interview', slug: 'mock-interview', price: 200000 }, '2027-01-05T00:00:00.000Z');
    expect(p).toMatchObject({ fulfillment: 'mentoring_booking', offer: 'mentoring', maxPerUser: null, unit: '/ sesi' });
  });

  it('only offers types whose purchase flow exists', () => {
    expect(isCreatableProductType('digital')).toBe(true);
    expect(isCreatableProductType('portfolio_review')).toBe(false);
    expect(isCreatableProductType('bundle')).toBe(false);
  });
});

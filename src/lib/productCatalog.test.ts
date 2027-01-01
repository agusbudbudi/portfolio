import { describe, expect, it } from 'vitest';
import { buildCatalog, catalogFromPrice, catalogPrice, heldOrders, shortBullet } from './productCatalog';
import { PRODUCT_SEED } from './productSeed';
import type { Order, PublicProduct } from '../types/commerce';

const NOW = Date.parse('2027-01-10T00:00:00Z');
const seed = PRODUCT_SEED as PublicProduct[];
const kit = seed.find((p) => p.id === 'interview-kit')!;
const review = seed.find((p) => p.id === 'portfolio-review')!;
const mentoring = seed.filter((p) => p.offer === 'mentoring');

describe('catalog price', () => {
  it('uses the review settings price for Portfolio Review and hides it while reviews are closed', () => {
    expect(catalogPrice(review, 39000)).toEqual({ price: 39000, from: true });
    expect(catalogPrice(review, null)).toBeNull();
  });
  it('starts from the lowest variant', () => {
    const p = { ...kit, variants: [{ key: 'a', label: 'A', price: 90000 }, { key: 'b', label: 'B', price: 60000 }] };
    expect(catalogPrice(p, null)).toEqual({ price: 60000, from: true });
    expect(catalogPrice(kit, null)).toEqual({ price: 79000, from: false });
  });
});

describe('buildCatalog', () => {
  it('lists active products only, so a draft kit shows once it is set active', () => {
    const groups = buildCatalog(seed, { nowMs: NOW, reviewFrom: 49000 });
    expect(groups.map((g) => g.offer)).toEqual(['portfolio_review', 'mentoring']);
    const withKit = buildCatalog([...seed.filter((p) => p.id !== 'interview-kit'), { ...kit, status: 'active' }], { nowMs: NOW, reviewFrom: 49000 });
    expect(withKit.map((g) => g.offer)).toEqual(['kit', 'portfolio_review', 'mentoring']);
    expect(withKit[0].items[0].saleState).toBe('preorder');
  });
  it('keeps upcoming sales, drops closed ones', () => {
    const upcoming = { ...mentoring[0], saleStartsAt: '2027-02-01T00:00:00Z' };
    const closed = { ...mentoring[1], saleEndsAt: '2027-01-01T00:00:00Z' };
    const [group] = buildCatalog([upcoming, closed, mentoring[2]], { nowMs: NOW, reviewFrom: null });
    expect(group.items.map((i) => [i.product.id, i.saleState])).toEqual([[upcoming.id, 'upcoming'], [mentoring[2].id, 'open']]);
  });
  it('orders items by sortOrder and gives each group its lowest price', () => {
    const [group] = buildCatalog([...mentoring].reverse(), { nowMs: NOW, reviewFrom: null });
    expect(group.items.map((i) => i.product.id)).toEqual(mentoring.map((p) => p.id));
    expect(group.fromPrice).toBe(99000);
  });
  it('gives the catalog-wide lowest price', () => {
    expect(catalogFromPrice(buildCatalog(seed, { nowMs: NOW, reviewFrom: 49000 }))).toBe(49000);
    expect(catalogFromPrice([])).toBeNull();
  });
});

describe('heldOrders', () => {
  const order = (over: Partial<Order>): Pick<Order, 'id' | 'productId' | 'status' | 'fulfillment'> => ({
    id: 'ord_1', productId: kit.id, status: 'paid', fulfillment: 'digital_delivery', ...over,
  });
  it('marks a one-per-buyer product the account holds', () => {
    expect(heldOrders([order({})], seed).get(kit.id)).toBe('ord_1');
    expect(heldOrders([order({ status: 'payment_submitted' })], seed).has(kit.id)).toBe(true);
  });
  it('ignores ended orders, unlimited products and mirrored orders', () => {
    expect(heldOrders([order({ status: 'expired' }), order({ status: 'refunded' })], seed).size).toBe(0);
    expect(heldOrders([order({ productId: 'mentoring-single', fulfillment: 'mentoring_booking' })], seed).size).toBe(0);
    expect(heldOrders([order({})], [{ ...kit, maxPerUser: null }]).size).toBe(0);
  });
});

describe('shortBullet', () => {
  it('keeps the point before a colon, comma or parenthesis', () => {
    expect(shortBullet('Satu project SplitBill yang dikerjakan lengkap: analisis PRD, test case')).toBe('Satu project SplitBill yang dikerjakan lengkap');
    expect(shortBullet('30 pertanyaan interview QA junior dengan contoh jawaban, alasan ditanyakan')).toBe('30 pertanyaan interview QA junior dengan contoh jawaban');
    expect(shortBullet('Review CV (opsional)')).toBe('Review CV');
  });
  it('leaves short or unsplittable text alone', () => {
    expect(shortBullet('1x sesi 60 menit')).toBe('1x sesi 60 menit');
    expect(shortBullet('Go, lalu cek')).toBe('Go, lalu cek');
  });
});

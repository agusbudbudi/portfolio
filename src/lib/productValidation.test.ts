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

describe('pre-order and delivery date', () => {
  it('needs the product ready by the time the pre-order ends', () => {
    const ok = validateProductEdit({ ...kit, preorderUntil: '2027-01-31T16:59:59.999Z', deliveryDate: '2027-02-01' });
    expect(ok).toMatchObject({ ok: true });
    const late = validateProductEdit({ ...kit, preorderUntil: '2027-01-10T16:59:59.999Z', deliveryDate: '2027-01-20' });
    expect(late).toMatchObject({ ok: false });
  });
});

describe('product gallery images', () => {
  const img = (n: number) => ({ url: `https://abc.public.blob.vercel-storage.com/Products/${n}.webp`, alt: `Gambar ${n}` });
  it('keeps up to 10 images from our public store, in order', () => {
    const r = validateProductEdit({ ...kit, content: { ...kit.content, images: [img(1), img(2)] } });
    expect(r.ok && r.value.content.images).toEqual([img(1), img(2)]);
  });
  it('refuses more than 10, outside links and missing alt text', () => {
    const many = validateProductEdit({ ...kit, content: { ...kit.content, images: Array.from({ length: 11 }, (_, i) => img(i)) } });
    expect(many.ok).toBe(false);
    const bad = validateProductEdit({ ...kit, content: { ...kit.content, images: [{ url: 'https://evil.example.com/a.png', alt: '' }] } });
    expect(!bad.ok && bad.errors.join(' ')).toMatch(/upload ulang.*teks alternatif|teks alternatif.*upload ulang|upload ulang/);
    if (!bad.ok) expect(bad.errors.join(' ')).toMatch(/teks alternatif/);
  });
});


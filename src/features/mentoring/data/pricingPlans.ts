import type { PublicProduct } from '../../../types/commerce';
// Mentoring price list: fallback copy of the mentoring products in the catalog
// (Admin › Produk is the source for the pricing cards; see mentoringPlansFrom
// below). Static copy (SEO, "Mulai Rp…") still reads these, so keep them in step.
export interface MentoringPlan {
  /** Product id / slug in the catalog (booking link `?paket=<slug>`). */
  id: string;
  slug: string;
  name: string;
  originalPrice?: string;
  price: string;
  unit: string;
  promoLabel?: string;
  description: string;
  features: string[];
  highlighted: boolean;
  cta: string;
}

export const MENTORING_PLANS: MentoringPlan[] = [
  {
    id: 'mentoring-single',
    slug: 'mentoring-single',
    name: 'Single Session',
    originalPrice: 'Rp150.000',
    price: 'Rp99.000',
    unit: '/ sesi',
    promoLabel: 'Promo 34%',
    description: 'Cocok buat coba dulu atau bahas 1 topik spesifik.',
    features: [
      '1x sesi 60 menit',
      '1-on-1 dengan mentor',
      'Pilih hingga 2-3 topik per sesi',
      'Konfirmasi via WhatsApp',
    ],
    highlighted: false,
    cta: 'Booking Single Session',
  },
  {
    id: 'mentoring-pack-3',
    slug: 'mentoring-pack-3',
    name: 'Paket 3 Sesi',
    // Must stay below 1 promo session + 2 regular ones (Rp99.000 + 2 × Rp150.000 = Rp399.000).
    price: 'Rp375.000',
    unit: '/ paket',
    description: 'Lebih hemat Rp24.000 dibanding beli 3 sesi satuan. Cocok buat progres berkelanjutan.',
    features: [
      '3x sesi 60 menit',
      '1-on-1 dengan mentor',
      'Prioritas pilih jadwal',
      'Bebas ganti topik tiap sesi',
      'Konfirmasi via WhatsApp',
    ],
    highlighted: true,
    cta: 'Booking Paket 3 Sesi',
  },
  {
    id: 'mentoring-interview-prep',
    slug: 'mentoring-interview-prep',
    name: 'Interview Preparation',
    price: 'Rp150.000',
    unit: '/ sesi',
    description: 'Fokus persiapan interview: mock interview & review CV/portfolio QA.',
    features: [
      '1x sesi 60 menit',
      '1-on-1 dengan mentor',
      'Mock interview teknikal QA',
      'Review CV & portfolio',
      'Konfirmasi via WhatsApp',
    ],
    highlighted: false,
    cta: 'Booking Interview Prep',
  },
];

/** "Rp150.000" → 150000. */
const rupiah = (s: string) => Number(s.replace(/\D/g, ''));

/** Discount off the original price in %, rounded (null when there is none). */
export function planDiscount(plan: MentoringPlan): number | null {
  if (!plan.originalPrice) return null;
  const original = rupiah(plan.originalPrice);
  const price = rupiah(plan.price);
  return original > price ? Math.round((1 - price / original) * 100) : null;
}

// ---- From the product catalog ------------------------------------------------
// Mentoring prices now live in `products` (Admin › Produk). MENTORING_PLANS
// above stays as the fallback and as the source for static copy (SEO, bot HTML,
// "Mulai Rp…" lines), so keep the two in step when a price changes.


const idr = (n: number) => `Rp${n.toLocaleString('id-ID')}`;

/** A mentoring product as a pricing card. */
export function planFromProduct(p: PublicProduct): MentoringPlan {
  const discount = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : null;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: idr(p.price),
    originalPrice: p.compareAtPrice ? idr(p.compareAtPrice) : undefined,
    unit: p.unit ?? '',
    promoLabel: discount ? `Promo ${discount}%` : undefined,
    description: p.content.subheadline ?? '',
    features: p.content.features ?? [],
    highlighted: !!p.content.highlighted,
    cta: p.content.ctaLabel ?? `Booking ${p.name}`,
  };
}

/** Catalog plans when the catalog answered with mentoring products, else the code list. */
export function mentoringPlansFrom(products: PublicProduct[] | null): MentoringPlan[] {
  const fromDb = (products ?? []).filter((p) => p.offer === 'mentoring').map(planFromProduct);
  return fromDb.length ? fromDb : MENTORING_PLANS;
}

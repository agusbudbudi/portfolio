// Product types an admin can create (Admin › Produk › Tambah produk), with the
// defaults each one starts from. Only types whose purchase flow exists are
// offered: a digital product sells end to end through orders; a mentoring
// product is a plan on the price list, booked through the booking wizard.
// Portfolio Review is a single product owned by its own flow (not creatable).
import type { Product, ProductFulfillment, ProductOffer } from '../types/commerce';

export type CreatableProductType = 'digital' | 'mentoring';

export const PRODUCT_TYPES: Record<CreatableProductType, {
  label: string;
  description: string;
  offer: ProductOffer;
  fulfillment: ProductFulfillment;
  defaults: Partial<Product>;
}> = {
  digital: {
    label: 'Produk digital',
    description: 'Kit, ebook, template. Dibeli lewat pesanan (transfer), dikirim lewat email.',
    offer: 'kit',
    fulfillment: 'digital_delivery',
    defaults: { unit: 'sekali bayar', maxPerUser: 1, content: { ctaLabel: 'Beli sekarang' } },
  },
  mentoring: {
    label: 'Paket mentoring',
    description: 'Tampil di daftar harga mentoring; dibooking lewat halaman booking.',
    offer: 'mentoring',
    fulfillment: 'mentoring_booking',
    defaults: { unit: '/ sesi', maxPerUser: null, content: { ctaLabel: 'Booking sesi' } },
  },
};

export const FULFILLMENT_LABEL: Record<ProductFulfillment, string> = {
  digital_delivery: 'Produk digital (dikirim lewat email)',
  portfolio_review: 'Review Portfolio (dikelola di menu Review)',
  mentoring_booking: 'Paket mentoring (booking)',
};

export function isCreatableProductType(v: unknown): v is CreatableProductType {
  return v === 'digital' || v === 'mentoring';
}

/** A new draft product of a type. The slug becomes the permanent id too. */
export function newProduct(type: CreatableProductType, input: { name: string; slug: string; price: number }, nowIso: string): Product {
  const t = PRODUCT_TYPES[type];
  return {
    id: input.slug,
    slug: input.slug,
    name: input.name,
    offer: t.offer,
    fulfillment: t.fulfillment,
    status: 'draft',
    price: input.price,
    compareAtPrice: null,
    unit: null,
    variants: [],
    maxPerUser: null,
    saleStartsAt: null,
    saleEndsAt: null,
    preorderUntil: null,
    deliveryDate: null,
    content: {},
    deliveryUrl: null,
    kitId: null,
    seoTitle: null,
    seoDescription: null,
    ogImageUrl: null,
    publishedAt: null,
    sortOrder: 100,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...t.defaults,
  } as Product;
}

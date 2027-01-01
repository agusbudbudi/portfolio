// Validates an admin edit of a product (Admin › Produk), for the API and the form.
// `id`, `offer` and `fulfillment` are fixed by code and never read from input.
import type { Product, ProductContent, ProductImage, ProductPreview, ProductStatus, ProductVariant } from '../types/commerce';

export const PRODUCT_LIMITS = {
  name: 80,
  unit: 20,
  variants: 50,
  variantLabel: 60,
  headline: 120,
  subheadline: 300,
  listItems: 12,
  listItem: 200,
  sampleTitle: 80,
  sampleQuestion: 200,
  sampleParagraphs: 6,
  sampleParagraph: 1200,
  ctaLabel: 40,
  url: 500,
  seoTitle: 70,
  seoDescription: 170,
  images: 10,
  imageAlt: 140,
  previews: 6,
  previewTitle: 80,
  previewDescription: 300,
  previewsTitle: 80,
  maxPrice: 100_000_000,
} as const;

/** The fields an admin may change. */
export type ProductEdit = Pick<Product,
  'slug' | 'name' | 'status' | 'price' | 'compareAtPrice' | 'unit' | 'variants' | 'maxPerUser' | 'saleStartsAt' | 'saleEndsAt'
  | 'preorderUntil' | 'deliveryDate' | 'content' | 'deliveryUrl' | 'kitId' | 'seoTitle' | 'seoDescription' | 'ogImageUrl' | 'sortOrder'>;

/** URL slug: lowercase letters, digits and single dashes, 2-60 chars. */
export const PRODUCT_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function isProductSlug(v: unknown): v is string {
  return typeof v === 'string' && v.length >= 2 && v.length <= 60 && PRODUCT_SLUG_RE.test(v);
}

/** "QA Interview Kit!" → "qa-interview-kit". */
export function productSlugify(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
}

export type ProductValidation = { ok: true; value: ProductEdit } | { ok: false; errors: string[] };

const STATUSES: readonly ProductStatus[] = ['draft', 'active', 'archived'];

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const isPrice = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= PRODUCT_LIMITS.maxPrice;
const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v)) && /^\d{4}-\d{2}-\d{2}T/.test(v);

function optionalText(v: unknown, max: number, field: string, errors: string[]): string | undefined {
  const s = text(v);
  if (!s) return undefined;
  if (s.length > max) errors.push(`${field}: maksimal ${max} karakter.`);
  return s;
}

function textList(v: unknown, field: string, errors: string[], maxItems: number = PRODUCT_LIMITS.listItems, maxLen: number = PRODUCT_LIMITS.listItem): string[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) { errors.push(`${field}: harus daftar.`); return undefined; }
  const items = v.map(text).filter(Boolean);
  if (items.length > maxItems) errors.push(`${field}: maksimal ${maxItems} butir.`);
  if (items.some((s) => s.length > maxLen)) errors.push(`${field}: tiap butir maksimal ${maxLen} karakter.`);
  return items.length ? items : undefined;
}

function validateContent(v: unknown, errors: string[]): ProductContent {
  if (v === undefined || v === null) return {};
  if (typeof v !== 'object' || Array.isArray(v)) { errors.push('content: harus objek.'); return {}; }
  const c = v as Record<string, unknown>;
  const content: ProductContent = {};
  const headline = optionalText(c.headline, PRODUCT_LIMITS.headline, 'Judul halaman', errors);
  if (headline) content.headline = headline;
  const sub = optionalText(c.subheadline, PRODUCT_LIMITS.subheadline, 'Deskripsi singkat', errors);
  if (sub) content.subheadline = sub;
  const includes = textList(c.includes, 'Yang didapat', errors);
  if (includes) content.includes = includes;
  const notes = textList(c.notes, 'Catatan', errors, 6);
  if (notes) content.notes = notes;
  const features = textList(c.features, 'Fitur', errors, 8, 80);
  if (features) content.features = features;
  const cta = optionalText(c.ctaLabel, PRODUCT_LIMITS.ctaLabel, 'Label tombol', errors);
  if (cta) content.ctaLabel = cta;
  if (c.askInterviewWindow === true) content.askInterviewWindow = true;
  const images = validateImages(c.images, errors);
  if (images.length) content.images = images;
  const previews = validatePreviews(c.previews, errors);
  if (previews.length) content.previews = previews;
  const previewsTitle = optionalText(c.previewsTitle, PRODUCT_LIMITS.previewsTitle, 'Judul preview', errors);
  if (previewsTitle) content.previewsTitle = previewsTitle;
  if (c.highlighted === true) content.highlighted = true;

  if (c.sample !== undefined && c.sample !== null) {
    const s = c.sample as Record<string, unknown>;
    const title = text(s.title);
    const question = text(s.question);
    const answer = textList(s.answer, 'Contoh jawaban', errors, PRODUCT_LIMITS.sampleParagraphs, PRODUCT_LIMITS.sampleParagraph) ?? [];
    if (title || question || answer.length) {
      if (!question || !answer.length) errors.push('Contoh: pertanyaan dan jawaban wajib diisi bersama.');
      if (title.length > PRODUCT_LIMITS.sampleTitle) errors.push(`Contoh: judul maksimal ${PRODUCT_LIMITS.sampleTitle} karakter.`);
      if (question.length > PRODUCT_LIMITS.sampleQuestion) errors.push(`Contoh: pertanyaan maksimal ${PRODUCT_LIMITS.sampleQuestion} karakter.`);
      content.sample = { title: title || 'Contoh isi', question, answer };
    }
  }

  return content;
}

/** Product gallery images live in our public Blob store only (uploaded with /api/upload feature "product"). */
export function isProductImageUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function validateImages(v: unknown, errors: string[]): ProductImage[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) { errors.push('Gambar: harus daftar.'); return []; }
  if (v.length > PRODUCT_LIMITS.images) errors.push(`Gambar: maksimal ${PRODUCT_LIMITS.images}.`);
  return v.slice(0, PRODUCT_LIMITS.images).map((raw, i) => {
    const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const url = text(r.url);
    const alt = text(r.alt);
    if (!isProductImageUrl(url)) errors.push(`Gambar ${i + 1}: upload ulang gambarnya.`);
    if (!alt) errors.push(`Gambar ${i + 1}: isi teks alternatif (deskripsi gambar).`);
    else if (alt.length > PRODUCT_LIMITS.imageAlt) errors.push(`Gambar ${i + 1}: teks alternatif maksimal ${PRODUCT_LIMITS.imageAlt} karakter.`);
    return { url, alt };
  });
}

function validatePreviews(v: unknown, errors: string[]): ProductPreview[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) { errors.push('Preview: harus daftar.'); return []; }
  if (v.length > PRODUCT_LIMITS.previews) errors.push(`Preview: maksimal ${PRODUCT_LIMITS.previews}.`);
  return v.slice(0, PRODUCT_LIMITS.previews).map((raw, i) => {
    const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const url = text(r.url);
    const title = text(r.title);
    const description = text(r.description);
    if (!isProductImageUrl(url)) errors.push(`Preview ${i + 1}: upload ulang gambarnya.`);
    if (!title) errors.push(`Preview ${i + 1}: isi judul.`);
    else if (title.length > PRODUCT_LIMITS.previewTitle) errors.push(`Preview ${i + 1}: judul maksimal ${PRODUCT_LIMITS.previewTitle} karakter.`);
    if (description.length > PRODUCT_LIMITS.previewDescription) errors.push(`Preview ${i + 1}: deskripsi maksimal ${PRODUCT_LIMITS.previewDescription} karakter.`);
    return { url, title, ...(description ? { description } : {}) };
  });
}

function validateVariants(v: unknown, errors: string[]): ProductVariant[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) { errors.push('Varian: harus daftar.'); return []; }
  if (v.length > PRODUCT_LIMITS.variants) errors.push(`Varian: maksimal ${PRODUCT_LIMITS.variants}.`);
  const out: ProductVariant[] = [];
  const seen = new Set<string>();
  for (const raw of v) {
    const r = (raw ?? {}) as Record<string, unknown>;
    const key = text(r.key);
    const label = text(r.label);
    if (!/^[a-z0-9-]{1,60}$/.test(key)) { errors.push(`Varian "${key || '?'}": key huruf kecil, angka, tanda hubung.`); continue; }
    if (seen.has(key)) { errors.push(`Varian "${key}" dobel.`); continue; }
    seen.add(key);
    if (!label || label.length > PRODUCT_LIMITS.variantLabel) errors.push(`Varian "${key}": label 1-${PRODUCT_LIMITS.variantLabel} karakter.`);
    if (!isPrice(r.price)) errors.push(`Varian "${key}": harga harus angka bulat Rupiah.`);
    out.push({ key, label, price: isPrice(r.price) ? r.price : 0 });
  }
  return out;
}

export function validateProductEdit(input: unknown): ProductValidation {
  const errors: string[] = [];
  const b = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;

  const slug = text(b.slug);
  if (!isProductSlug(slug)) errors.push('Slug: 2-60 karakter, huruf kecil, angka, dan tanda hubung.');
  const name = text(b.name);
  if (name.length < 2 || name.length > PRODUCT_LIMITS.name) errors.push(`Nama: 2-${PRODUCT_LIMITS.name} karakter.`);
  const status = STATUSES.includes(b.status as ProductStatus) ? (b.status as ProductStatus) : null;
  if (!status) errors.push('Status: draft, active atau archived.');
  if (!isPrice(b.price)) errors.push('Harga: angka bulat Rupiah.');
  const compareAtPrice = b.compareAtPrice === null || b.compareAtPrice === undefined || b.compareAtPrice === '' ? null : b.compareAtPrice;
  if (compareAtPrice !== null && (!isPrice(compareAtPrice) || (isPrice(b.price) && compareAtPrice <= b.price))) {
    errors.push('Harga coret: harus lebih tinggi dari harga.');
  }
  const unit = text(b.unit) || null;
  if (unit && unit.length > PRODUCT_LIMITS.unit) errors.push(`Satuan: maksimal ${PRODUCT_LIMITS.unit} karakter.`);
  const maxPerUser = b.maxPerUser === 1 ? 1 : b.maxPerUser === null || b.maxPerUser === undefined ? null : NaN;
  if (Number.isNaN(maxPerUser)) errors.push('Batas per akun: 1 atau kosong.');

  const dates: Record<'saleStartsAt' | 'saleEndsAt' | 'preorderUntil', string | null> = { saleStartsAt: null, saleEndsAt: null, preorderUntil: null };
  for (const key of Object.keys(dates) as (keyof typeof dates)[]) {
    const v = b[key];
    if (v === null || v === undefined || v === '') continue;
    if (!isIso(v)) errors.push(`${key}: tanggal tidak valid.`);
    else dates[key] = new Date(v).toISOString();
  }
  if (dates.saleStartsAt && dates.saleEndsAt && dates.saleStartsAt >= dates.saleEndsAt) errors.push('Penjualan: tanggal selesai harus setelah tanggal mulai.');
  if (dates.preorderUntil && dates.saleEndsAt && dates.preorderUntil > dates.saleEndsAt) errors.push('Pre-order harus berakhir sebelum penjualan ditutup.');

  const deliveryDate = text(b.deliveryDate) || null;
  if (deliveryDate && !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) errors.push('Tanggal kirim: format YYYY-MM-DD.');
  // Orders after the pre-order are told the product is ready, so it must be by then
  // (00:00 WIB of the delivery date at the latest a second after the pre-order ends).
  else if (deliveryDate && dates.preorderUntil
    && Date.parse(`${deliveryDate}T00:00:00+07:00`) > Date.parse(dates.preorderUntil) + 1000) {
    errors.push('Tanggal kirim harus paling lambat saat pre-order berakhir.');
  }
  const deliveryUrl = text(b.deliveryUrl) || null;
  if (deliveryUrl && (!/^https:\/\/\S+$/.test(deliveryUrl) || deliveryUrl.length > PRODUCT_LIMITS.url)) errors.push('Link pengiriman: harus https:// dan maksimal 500 karakter.');
  const kitId = text(b.kitId) || null;
  if (kitId && !/^kit_[a-z0-9]{6,40}$/.test(kitId)) errors.push('Kit: pilih kit dari daftar.');
  const seoTitle = text(b.seoTitle) || null;
  if (seoTitle && seoTitle.length > PRODUCT_LIMITS.seoTitle) errors.push(`Judul SEO: maksimal ${PRODUCT_LIMITS.seoTitle} karakter.`);
  const seoDescription = text(b.seoDescription) || null;
  if (seoDescription && seoDescription.length > PRODUCT_LIMITS.seoDescription) errors.push(`Deskripsi SEO: maksimal ${PRODUCT_LIMITS.seoDescription} karakter.`);
  const ogImageUrl = text(b.ogImageUrl) || null;
  if (ogImageUrl && (!/^https:\/\/\S+$/.test(ogImageUrl) || ogImageUrl.length > PRODUCT_LIMITS.url)) errors.push('Gambar preview: harus https:// dan maksimal 500 karakter.');
  const sortOrder = typeof b.sortOrder === 'number' && Number.isInteger(b.sortOrder) ? b.sortOrder : 0;

  const variants = validateVariants(b.variants, errors);
  const content = validateContent(b.content, errors);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      slug, name, status: status!, price: b.price as number, compareAtPrice: compareAtPrice as number | null, unit, variants,
      maxPerUser: maxPerUser as 1 | null, ...dates, deliveryDate, content, deliveryUrl, kitId, seoTitle, seoDescription, ogImageUrl, sortOrder,
    },
  };
}

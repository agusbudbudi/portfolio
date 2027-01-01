// Product catalog (`products`). Seeded once from src/lib/productSeed.ts (INSERT
// OR IGNORE by id, so an admin's edits and archived rows are never overwritten),
// then edited in Admin › Produk with compare-and-swap on updated_at.
import { getClient, migrate } from './turso.js';
import { PRODUCT_SEED } from '../../src/lib/productSeed.js';
import type { ProductEdit } from '../../src/lib/productValidation.js';
import type { Product, ProductContent, ProductVariant, PublicProduct } from '../../src/types/commerce.js';

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

function parseJson<T>(v: unknown, fallback: T): T {
  if (typeof v !== 'string') return fallback;
  try { return JSON.parse(v) as T; } catch { return fallback; }
}

function toProduct(row: Row): Product {
  return {
    id: row.id as string,
    slug: (row.slug as string) || (row.id as string),
    name: row.name as string,
    offer: row.offer as Product['offer'],
    fulfillment: row.fulfillment as Product['fulfillment'],
    status: row.status as Product['status'],
    price: Number(row.price),
    compareAtPrice: row.compare_at_price === null || row.compare_at_price === undefined ? null : Number(row.compare_at_price),
    unit: str(row.unit),
    variants: parseJson<ProductVariant[]>(row.variants, []),
    maxPerUser: row.max_per_user === null || row.max_per_user === undefined ? null : Number(row.max_per_user),
    saleStartsAt: str(row.sale_starts_at),
    saleEndsAt: str(row.sale_ends_at),
    preorderUntil: str(row.preorder_until),
    deliveryDate: str(row.delivery_date),
    content: parseJson<ProductContent>(row.content, {}),
    deliveryUrl: str(row.delivery_url),
    kitId: str(row.kit_id),
    seoTitle: str(row.seo_title),
    seoDescription: str(row.seo_description),
    ogImageUrl: str(row.og_image_url),
    publishedAt: str(row.published_at),
    sortOrder: Number(row.sort_order) || 0,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export function toPublicProduct(product: Product): PublicProduct {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the delivery link is private
  const { deliveryUrl, ...rest } = product;
  return rest;
}

let seeded = false;

function insertStatement(p: Product, mode: 'OR IGNORE' | '' = '') {
  return {
    sql: `INSERT ${mode} INTO products
            (id, slug, name, offer, fulfillment, status, price, compare_at_price, unit, variants, max_per_user,
             sale_starts_at, sale_ends_at, preorder_until, delivery_date, content, delivery_url, kit_id,
             seo_title, seo_description, og_image_url, published_at, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      p.id, p.slug, p.name, p.offer, p.fulfillment, p.status, p.price, p.compareAtPrice, p.unit, JSON.stringify(p.variants), p.maxPerUser,
      p.saleStartsAt, p.saleEndsAt, p.preorderUntil, p.deliveryDate, JSON.stringify(p.content), p.deliveryUrl, p.kitId,
      p.seoTitle, p.seoDescription, p.ogImageUrl, p.publishedAt, p.sortOrder, p.createdAt, p.updatedAt,
    ],
  };
}

/** Writes seed products that don't exist yet. Cheap after the first call per instance. */
export async function ensureProductsSeeded(): Promise<void> {
  await migrate();
  if (seeded) return;
  await getClient().batch(PRODUCT_SEED.map((p) => insertStatement(p, 'OR IGNORE')), 'write');
  seeded = true;
}

export async function listProducts(opts: { includeHidden?: boolean } = {}): Promise<Product[]> {
  await ensureProductsSeeded();
  const result = await getClient().execute(
    opts.includeHidden
      ? 'SELECT * FROM products ORDER BY sort_order, id'
      : "SELECT * FROM products WHERE status = 'active' ORDER BY sort_order, id",
  );
  return result.rows.map((r) => toProduct(r as Row));
}

export async function readProduct(id: string): Promise<Product | null> {
  await ensureProductsSeeded();
  const result = await getClient().execute({ sql: 'SELECT * FROM products WHERE id = ?', args: [id] });
  const row = result.rows[0] as Row | undefined;
  return row ? toProduct(row) : null;
}

/** Product by its URL slug (falls back to the id, for links made before slugs). */
export async function readProductBySlug(slug: string): Promise<Product | null> {
  await ensureProductsSeeded();
  const result = await getClient().execute({ sql: 'SELECT * FROM products WHERE slug = ? OR id = ? ORDER BY (slug = ?) DESC LIMIT 1', args: [slug, slug, slug] });
  const row = result.rows[0] as Row | undefined;
  return row ? toProduct(row) : null;
}

/** New product (admin). False when the id or slug is taken. */
export async function createProduct(product: Product): Promise<boolean> {
  await ensureProductsSeeded();
  try {
    await getClient().execute(insertStatement(product));
    return true;
  } catch (err) {
    if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) return false;
    throw err;
  }
}

export async function productHasOrders(id: string): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT 1 FROM orders WHERE product_id = ? LIMIT 1', args: [id] });
  return result.rows.length > 0;
}

export type ProductWrite = { ok: true; product: Product } | { ok: false; reason: 'not_found' | 'conflict'; current?: Product };

/** Full replace of the editable fields, only when `expectedUpdatedAt` still matches. */
export async function updateProduct(id: string, edit: ProductEdit, expectedUpdatedAt: string): Promise<ProductWrite> {
  await ensureProductsSeeded();
  const now = new Date().toISOString();
  const result = await getClient().execute({
    sql: `UPDATE products SET
            slug = ?, name = ?, status = ?, price = ?, compare_at_price = ?, unit = ?, variants = ?, max_per_user = ?,
            sale_starts_at = ?, sale_ends_at = ?, preorder_until = ?, delivery_date = ?, content = ?, delivery_url = ?, kit_id = ?,
            seo_title = ?, seo_description = ?, og_image_url = ?,
            published_at = COALESCE(published_at, CASE WHEN ? = 'active' THEN ? ELSE NULL END),
            sort_order = ?, updated_at = ?
          WHERE id = ? AND updated_at = ?`,
    args: [
      edit.slug, edit.name, edit.status, edit.price, edit.compareAtPrice, edit.unit, JSON.stringify(edit.variants), edit.maxPerUser,
      edit.saleStartsAt, edit.saleEndsAt, edit.preorderUntil, edit.deliveryDate, JSON.stringify(edit.content), edit.deliveryUrl, edit.kitId,
      edit.seoTitle, edit.seoDescription, edit.ogImageUrl, edit.status, now,
      edit.sortOrder, now, id, expectedUpdatedAt,
    ],
  });
  const current = await readProduct(id);
  if (!current) return { ok: false, reason: 'not_found' };
  if (result.rowsAffected === 0) return { ok: false, reason: 'conflict', current };
  return { ok: true, product: current };
}

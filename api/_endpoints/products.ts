// Product catalog API.
//
//   GET /api/products                    public: { products: PublicProduct[] } (active only; ?offer= filters)
//   GET  /api/products/:slug             public: PublicProduct + { saleState } (slug, or id; active only, edge-cached 60s)
//                                        ?preview=1 + admin session: drafts too, never cached
//   GET  /api/products/admin             admin: { products: Product[] } (all statuses, delivery link included)
//   POST /api/products/admin             admin: { type: digital|mentoring, name, slug, price } → 201 draft Product | 409 exists
//   PUT  /api/products/admin/:id         admin: full replace of the editable fields; header x-product-updated-at,
//                                        409 conflict / slug_locked (published or has orders) / slug_taken
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireSession, resolveAdminSession } from '../_lib/auth.js';
import { createProduct, listProducts, productHasOrders, readProduct, readProductBySlug, toPublicProduct, updateProduct } from '../_lib/productStore.js';
import { isCreatableProductType, newProduct } from '../../src/lib/productTemplates.js';
import { productSaleState } from '../../src/lib/orders.js';
import { isProductSlug, validateProductEdit } from '../../src/lib/productValidation.js';
import type { ProductOffer } from '../../src/types/commerce.js';

const ID_RE = /^[a-z0-9-]{1,60}$/;
const OFFERS: readonly ProductOffer[] = ['kit', 'portfolio_review', 'mentoring', 'bundle'];

async function handleList(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'method_not_allowed' }); }
  const offer = typeof req.query.offer === 'string' && OFFERS.includes(req.query.offer as ProductOffer) ? req.query.offer : null;
  const products = (await listProducts()).filter((p) => !offer || p.offer === offer).map(toPublicProduct);
  // Prices change rarely; a minute at the edge keeps pricing sections cheap.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({ products });
}

async function handleOne(req: VercelRequest, res: VercelResponse, slug: string) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'method_not_allowed' }); }
  const product = await readProductBySlug(slug);
  // ?preview=1 = an admin previewing a draft: personal, never cached. Without
  // it the answer is the same for everyone, so the edge keeps it a minute.
  const preview = req.query.preview === '1';
  if (preview) {
    res.setHeader('Cache-Control', 'no-store');
    const secret = process.env.SESSION_SECRET;
    const session = secret ? await requireSession(secret, req.headers.authorization) : null;
    if (!product || product.status === 'archived' || !session?.roles.includes('admin')) return res.status(404).json({ error: 'not_found' });
    return res.status(200).json({ ...toPublicProduct(product), saleState: productSaleState(product, Date.now()) });
  }
  if (!product || product.status !== 'active') {
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(404).json({ error: 'not_found' });
  }
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({ ...toPublicProduct(product), saleState: productSaleState(product, Date.now()) });
}

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ products: await listProducts({ includeHidden: true }) });

  const b = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
  if (!isCreatableProductType(b.type)) return res.status(400).json({ error: 'invalid_type', message: 'Tipe produk tidak bisa dibuat dari admin.' });
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const slug = typeof b.slug === 'string' ? b.slug.trim() : '';
  const price = b.price;
  const errors: string[] = [];
  if (name.length < 2 || name.length > 80) errors.push('Nama: 2-80 karakter.');
  if (!isProductSlug(slug)) errors.push('Slug: 2-60 karakter, huruf kecil, angka, dan tanda hubung.');
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0) errors.push('Harga: angka bulat Rupiah.');
  if (errors.length) return res.status(400).json({ error: 'invalid_product', errors });
  const product = newProduct(b.type, { name, slug, price: price as number }, new Date().toISOString());
  if (!(await createProduct(product))) return res.status(409).json({ error: 'exists', message: `Slug "${slug}" sudah dipakai produk lain.` });
  return res.status(201).json(await readProduct(product.id));
}

async function handleAdminUpdate(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'PUT') { res.setHeader('Allow', 'PUT'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  const expected = req.headers['x-product-updated-at'];
  if (typeof expected !== 'string' || !expected) return res.status(400).json({ error: 'missing_version', message: 'Header x-product-updated-at wajib.' });
  const result = validateProductEdit(req.body);
  if (!result.ok) return res.status(400).json({ error: 'invalid_product', errors: result.errors });
  const current = await readProduct(id);
  if (!current) return res.status(404).json({ error: 'not_found' });
  // The product page's order card has no variant picker yet, so a digital product with variants could not be bought.
  if (current.fulfillment === 'digital_delivery' && result.value.variants.length > 0) {
    return res.status(400).json({ error: 'invalid_product', errors: ['Varian belum bisa dipakai untuk produk digital: halaman produk belum punya pilihan varian.'] });
  }
  // A published page's address is shared: the slug is fixed once the product went live or was ordered.
  if (result.value.slug !== current.slug && (current.publishedAt || (await productHasOrders(id)))) {
    return res.status(409).json({ error: 'slug_locked', message: 'Slug tidak bisa diubah setelah produk pernah aktif atau dipesan.' });
  }
  let write;
  try {
    write = await updateProduct(id, result.value, expected);
  } catch (err) {
    if (err instanceof Error && /UNIQUE|constraint/i.test(err.message)) return res.status(409).json({ error: 'slug_taken', message: `Slug "${result.value.slug}" sudah dipakai produk lain.` });
    throw err;
  }
  if (!write.ok) {
    if (write.reason === 'not_found') return res.status(404).json({ error: 'not_found' });
    return res.status(409).json({ error: 'conflict', current: write.current });
  }
  return res.status(200).json(write.product);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, second] = path;
  if (path.length === 0) return handleList(req, res);
  if (first === 'admin' && path.length === 1) return handleAdminList(req, res);
  if (first === 'admin' && second && ID_RE.test(second) && path.length === 2) return handleAdminUpdate(req, res, second);
  if (first && ID_RE.test(first) && path.length === 1) return handleOne(req, res, first);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(404).json({ error: 'not_found' });
}

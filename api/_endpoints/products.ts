// Product catalog API.
//
//   GET /api/products                    public: { products: PublicProduct[] } (active only; ?offer= filters)
//   GET /api/products/:id                public: PublicProduct + { saleState } (draft products: admins only)
//   GET /api/products/admin              admin: { products: Product[] } (all statuses, delivery link included)
//   PUT /api/products/admin/:id          admin: full replace of the editable fields; header x-product-updated-at, 409 on conflict
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireSession, resolveAdminSession } from '../_lib/auth.js';
import { listProducts, readProduct, toPublicProduct, updateProduct } from '../_lib/productStore.js';
import { productSaleState } from '../../src/lib/orders.js';
import { validateProductEdit } from '../../src/lib/productValidation.js';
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

async function handleOne(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'method_not_allowed' }); }
  const product = await readProduct(id);
  res.setHeader('Cache-Control', 'no-store');
  if (!product || product.status === 'archived') return res.status(404).json({ error: 'not_found' });
  if (product.status === 'draft') {
    // A draft is previewed by admins only (the page reads the same endpoint).
    const secret = process.env.SESSION_SECRET;
    const session = secret ? await requireSession(secret, req.headers.authorization) : null;
    if (!session?.roles.includes('admin')) return res.status(404).json({ error: 'not_found' });
  }
  return res.status(200).json({ ...toPublicProduct(product), saleState: productSaleState(product, Date.now()) });
}

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ products: await listProducts({ includeHidden: true }) });
}

async function handleAdminUpdate(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'PUT') { res.setHeader('Allow', 'PUT'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!(await resolveAdminSession(req, res))) return;
  res.setHeader('Cache-Control', 'no-store');
  const expected = req.headers['x-product-updated-at'];
  if (typeof expected !== 'string' || !expected) return res.status(400).json({ error: 'missing_version', message: 'Header x-product-updated-at wajib.' });
  const result = validateProductEdit(req.body);
  if (!result.ok) return res.status(400).json({ error: 'invalid_product', errors: result.errors });
  const write = await updateProduct(id, result.value, expected);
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

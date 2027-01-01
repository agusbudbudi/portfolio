// End-to-end order flow (interview kit) through the real handlers, store and
// schema on a throwaway SQLite file. Blob is mocked; email is off. Also checks
// that Portfolio Review requests appear as orders (mirror).
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'orders-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.BLOB_PRIVATE_READ_WRITE_TOKEN = 'blob-test';
delete process.env.RESEND_API_KEY;

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const blobStore = new Map<string, Buffer>();
vi.mock('@vercel/blob', () => ({
  BlobError: class BlobError extends Error {},
  put: vi.fn(async (key: string, body: Buffer, opts: { access: string }) => {
    if (opts.access !== 'private') throw new Error('proof must be private');
    const url = `https://store.private.blob.vercel-storage.com/${key}`;
    blobStore.set(url, body);
    return { url, downloadUrl: url, pathname: key };
  }),
  get: vi.fn(async (url: string) => {
    const body = blobStore.get(url);
    if (!body) return null;
    return { statusCode: 200, stream: new Blob([body]).stream(), headers: new Headers(), blob: {} };
  }),
  del: vi.fn(async (url: string) => { blobStore.delete(url); }),
}));

const { default: orders } = await import('./orders');
const { default: products } = await import('./products');
const { getClient, migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { writeReviewSettings } = await import('../_lib/portfolioReviewStore');
const { readProduct, updateProduct } = await import('../_lib/productStore');
const { expireUnpaidOrders } = await import('../_lib/orderStore');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any; sent?: unknown }
type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

async function call(handler: Handler, method: string, route: string, opts: { token?: string; body?: unknown; query?: Record<string, string>; headers?: Record<string, string> } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean), ...(opts.query ?? {}) },
    headers: { ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...(opts.headers ?? {}) },
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    send(body: unknown) { out.sent = body; return res; },
    setHeader() { return res; },
    end() { return res; },
  } as unknown as VercelResponse;
  await handler(req, res);
  return out;
}

const now = new Date().toISOString();
let buyer = '';
let other = '';
let admin = '';
let orderId = '';
const proof = (methodId = 'bank00001') => ({ methodId, contentType: 'image/png', dataBase64: PNG.toString('base64'), sender: 'Rani Putri' });

beforeAll(async () => {
  await migrate();
  const db = getClient();
  for (const [id, roles] of [['u-buyer', ['mentee']], ['u-other', ['mentee']], ['u-admin', ['admin']]] as const) {
    await db.execute({
      sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [id, `sub-${id}`, `${id}@example.com`, id, JSON.stringify(roles), now, now],
    });
  }
  await writeReviewSettings({
    prices: {}, mentors: [], onlinePayment: false,
    paymentMethods: [{ id: 'bank00001', kind: 'bank', name: 'BCA', accountNumber: '123', accountName: 'Mentor QA' }],
  } as never, null);
  buyer = (await signSession('test-secret', 'u-buyer', ['mentee'])).token;
  other = (await signSession('test-secret', 'u-other', ['mentee'])).token;
  admin = (await signSession('test-secret', 'u-admin', ['admin'])).token;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('product catalog', () => {
  it('seeds the catalog; the draft kit is hidden from the public', async () => {
    const list = await call(products, 'GET', '');
    expect(list.json.products.map((p: { id: string }) => p.id)).toEqual(['portfolio-review', 'mentoring-single', 'mentoring-pack-3', 'mentoring-interview-prep']);
    expect(list.json.products.every((p: object) => !('deliveryUrl' in p))).toBe(true);
    expect((await call(products, 'GET', 'interview-kit')).status).toBe(404);
    // A draft is visible only as an admin preview (?preview=1), which is never cached.
    expect((await call(products, 'GET', 'interview-kit', { token: admin })).status).toBe(404);
    expect((await call(products, 'GET', 'interview-kit', { token: buyer, query: { preview: '1' } })).status).toBe(404);
    expect((await call(products, 'GET', 'interview-kit', { token: admin, query: { preview: '1' } })).json).toMatchObject({ id: 'interview-kit', saleState: 'draft' });
  });

  it('lets only admins edit, with a version check', async () => {
    const kit = (await readProduct('interview-kit'))!;
    const edit = { ...kit, status: 'active', deliveryUrl: 'https://drive.example.com/kit' };
    expect((await call(products, 'PUT', 'admin/interview-kit', { token: buyer, body: edit, headers: { 'x-product-updated-at': kit.updatedAt } })).status).toBe(401);
    expect((await call(products, 'PUT', 'admin/interview-kit', { token: admin, body: { ...edit, price: -1 }, headers: { 'x-product-updated-at': kit.updatedAt } })).status).toBe(400);
    const saved = await call(products, 'PUT', 'admin/interview-kit', { token: admin, body: edit, headers: { 'x-product-updated-at': kit.updatedAt } });
    expect(saved.status).toBe(200);
    expect(saved.json.status).toBe('active');
    // A stale version is refused.
    expect((await call(products, 'PUT', 'admin/interview-kit', { token: admin, body: edit, headers: { 'x-product-updated-at': kit.updatedAt } })).status).toBe(409);
    const pub = await call(products, 'GET', 'interview-kit');
    expect(pub.json.deliveryUrl).toBeUndefined();
  });
});

describe('product pages and admin create', () => {
  it('finds a product by slug, and by id for older links', async () => {
    expect((await call(products, 'GET', 'interview-kit')).json.slug).toBe('interview-kit');
    expect((await call(products, 'GET', 'mentoring-pack-3')).json).toMatchObject({ id: 'mentoring-pack-3', slug: 'mentoring-pack-3' });
  });

  it('creates only types whose purchase flow exists, as drafts with a unique slug', async () => {
    expect((await call(products, 'POST', 'admin', { token: admin, body: { type: 'portfolio_review', name: 'Review 2', slug: 'review-2', price: 1 } })).json.error).toBe('invalid_type');
    expect((await call(products, 'POST', 'admin', { token: buyer, body: { type: 'digital', name: 'Ebook', slug: 'ebook-test-case', price: 49000 } })).status).toBe(401);
    const created = await call(products, 'POST', 'admin', { token: admin, body: { type: 'digital', name: 'Ebook Test Case', slug: 'ebook-test-case', price: 49000 } });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({ id: 'ebook-test-case', slug: 'ebook-test-case', status: 'draft', fulfillment: 'digital_delivery', publishedAt: null });
    expect((await call(products, 'POST', 'admin', { token: admin, body: { type: 'mentoring', name: 'Dup', slug: 'ebook-test-case', price: 1 } })).json.error).toBe('exists');
    // A draft is hidden from the public.
    expect((await call(products, 'GET', 'ebook-test-case')).status).toBe(404);
  });

  it('lets a draft rename its slug, and locks it once the product went live', async () => {
    let p = (await readProduct('ebook-test-case'))!;
    const renamed = await call(products, 'PUT', 'admin/ebook-test-case', { token: admin, body: { ...p, slug: 'ebook-tc' }, headers: { 'x-product-updated-at': p.updatedAt } });
    expect(renamed.json.slug).toBe('ebook-tc');
    p = renamed.json;
    const live = await call(products, 'PUT', 'admin/ebook-test-case', { token: admin, body: { ...p, status: 'active' }, headers: { 'x-product-updated-at': p.updatedAt } });
    expect(live.json.publishedAt).not.toBeNull();
    p = live.json;
    const locked = await call(products, 'PUT', 'admin/ebook-test-case', { token: admin, body: { ...p, slug: 'ebook-baru' }, headers: { 'x-product-updated-at': p.updatedAt } });
    expect(locked.json.error).toBe('slug_locked');
    // Taken by another product.
    const other = (await call(products, 'POST', 'admin', { token: admin, body: { type: 'mentoring', name: 'Mock Interview', slug: 'mock-interview', price: 200000 } })).json;
    const taken = await call(products, 'PUT', 'admin/mock-interview', { token: admin, body: { ...other, slug: 'ebook-tc' }, headers: { 'x-product-updated-at': other.updatedAt } });
    expect(taken.json.error).toBe('slug_taken');
    expect((await call(products, 'GET', 'ebook-tc')).json.name).toBe('Ebook Test Case');
  });
});

describe('kit order flow', () => {
  it('refuses products bought through their own flow', async () => {
    expect((await call(orders, 'POST', '', { token: buyer, body: { productId: 'mentoring-single' } })).json.error).toBe('not_orderable');
    expect((await call(orders, 'POST', '', { body: { productId: 'interview-kit' } })).status).toBe(401);
  });

  it('creates one order per buyer, also when two arrive at once', async () => {
    const [a, b] = await Promise.all([
      call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit', details: { interviewWindow: 'within_month' }, source: 'kit_page' } }),
      call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit' } }),
    ]);
    const created = [a, b].find((r) => r.status === 201)!;
    const refused = [a, b].find((r) => r.status === 409)!;
    expect(created).toBeDefined();
    expect(refused.json).toMatchObject({ error: 'active_exists' });
    orderId = created.json.id;
    expect(created.json).toMatchObject({ status: 'awaiting_payment', amount: 79000, snapshot: { productName: 'QA Interview & Portfolio Kit' } });
    expect((await call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit', details: { interviewWindow: 'besok' } } })).status).toBe(400);
  });

  it('keeps an order private to its buyer', async () => {
    expect((await call(orders, 'GET', orderId, { token: other })).status).toBe(404);
    expect((await call(orders, 'PUT', `${orderId}/payment`, { token: other, body: proof() })).status).toBe(404);
    expect((await call(orders, 'GET', 'product/interview-kit', { token: buyer })).json.order.id).toBe(orderId);
    expect((await call(orders, 'GET', 'product/interview-kit', { token: other })).json.order).toBeNull();
  });

  it('describes what was bought on the detail (left side of the page)', async () => {
    const detail = await call(orders, 'GET', orderId, { token: buyer });
    expect(detail.json.item).toMatchObject({ kind: 'digital', productSlug: 'interview-kit' });
    expect(detail.json.item).not.toHaveProperty('includes');
    expect((await call(orders, 'GET', `admin/${orderId}`, { token: admin })).json.item).toMatchObject({ kind: 'digital' });
  });

  it('checks the proof, then reject → re-upload → confirm, once', async () => {
    const fake = await call(orders, 'PUT', `${orderId}/payment`, { token: buyer, body: { ...proof(), dataBase64: Buffer.from('nope').toString('base64') } });
    expect(fake.json.error).toBe('invalid_file');
    expect((await call(orders, 'PUT', `${orderId}/payment`, { token: buyer, body: proof('ghost') })).json.error).toBe('invalid_method');

    const sent = await call(orders, 'PUT', `${orderId}/payment`, { token: buyer, body: proof() });
    expect(sent.json).toMatchObject({ status: 'payment_submitted', payments: [{ provider: 'manual_transfer', status: 'submitted', hasProof: true }] });
    const paymentId = sent.json.payments[0].id;
    // Proof readable by the buyer and admin only.
    expect((await call(orders, 'GET', `${orderId}/payments/${paymentId}/proof`, { token: buyer })).status).toBe(200);
    expect((await call(orders, 'GET', `${orderId}/payments/${paymentId}/proof`, { token: other })).status).toBe(404);

    expect((await call(orders, 'POST', `admin/${orderId}/reject`, { token: admin, body: { reason: '' } })).status).toBe(400);
    const rejected = await call(orders, 'POST', `admin/${orderId}/reject`, { token: admin, body: { reason: 'Nominal tidak sesuai' } });
    expect(rejected.json).toMatchObject({ status: 'payment_rejected', rejectReason: 'Nominal tidak sesuai' });

    const again = await call(orders, 'PUT', `${orderId}/payment`, { token: buyer, body: proof() });
    expect(again.json.payments.map((p: { status: string }) => p.status)).toEqual(['submitted', 'rejected']);

    const [c1, c2] = await Promise.all([
      call(orders, 'POST', `admin/${orderId}/confirm`, { token: admin }),
      call(orders, 'POST', `admin/${orderId}/confirm`, { token: admin }),
    ]);
    expect([c1.status, c2.status].sort()).toEqual([200, 409]);
    const detail = await call(orders, 'GET', orderId, { token: buyer });
    expect(detail.json).toMatchObject({ status: 'paid', payments: [{ status: 'paid' }, { status: 'rejected' }] });
    const ent = await getClient().execute({ sql: 'SELECT kind, revoked_at FROM entitlements WHERE order_id = ?', args: [orderId] });
    expect(ent.rows).toEqual([expect.objectContaining({ kind: 'product:interview-kit', revoked_at: null })]);
    // Paid: no cancel, no second order.
    expect((await call(orders, 'POST', `${orderId}/cancel`, { token: buyer })).status).toBe(409);
    expect((await call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit' } })).json.error).toBe('active_exists');
  });

  it('delivers only with email configured, and refunds revoke access', async () => {
    const deliver = await call(orders, 'POST', `admin/${orderId}/deliver`, { token: admin });
    expect(deliver.json.error).toBe('email_failed'); // no RESEND env in tests: not marked as sent
    expect((await call(orders, 'GET', orderId, { token: buyer })).json.status).toBe('paid');

    const refund = await call(orders, 'POST', `admin/${orderId}/refund`, { token: admin, body: { note: 'Ditransfer balik ke BCA' } });
    expect(refund.json).toMatchObject({ status: 'refunded', refundNote: 'Ditransfer balik ke BCA' });
    const ent = await getClient().execute({ sql: 'SELECT revoked_at FROM entitlements WHERE order_id = ?', args: [orderId] });
    expect(ent.rows[0].revoked_at).not.toBeNull();
    // The confirmed payment is marked refunded too (reports), the rejected attempt stays rejected.
    const pays = await getClient().execute({ sql: "SELECT status FROM payments WHERE purpose = 'order' AND ref_id = ? ORDER BY created_at", args: [orderId] });
    expect(pays.rows.map((r) => r.status)).toEqual(['rejected', 'refunded']);
    // The slot is free again.
    const next = await call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit' } });
    expect(next.status).toBe(201);
    expect((await call(orders, 'POST', `${next.json.id}/cancel`, { token: buyer })).json.status).toBe('cancelled');
    // Cancelled before any proof: no money was sent, so there is nothing to refund.
    expect((await call(orders, 'POST', `admin/${next.json.id}/refund`, { token: admin, body: { note: 'Tes refund' } })).status).toBe(409);
  });

  it('removes a stored proof when the order changed before the write', async () => {
    const created = await call(orders, 'POST', '', { token: buyer, body: { productId: 'interview-kit' } });
    expect(created.status).toBe(201);
    // The window passed, but the (throttled) expiry sweep hasn't run: the status check passes, the write refuses.
    await getClient().execute({ sql: 'UPDATE orders SET expires_at = ? WHERE id = ?', args: [new Date(Date.now() - 1000).toISOString(), created.json.id] });
    const before = blobStore.size;
    const upload = await call(orders, 'PUT', `${created.json.id}/payment`, { token: buyer, body: proof() });
    expect(upload.status).toBe(409);
    expect(blobStore.size).toBe(before);
    await call(orders, 'POST', `${created.json.id}/cancel`, { token: buyer });
  });

  it('expires an unpaid order after 48 hours', async () => {
    const created = await call(orders, 'POST', '', { token: other, body: { productId: 'interview-kit' } });
    await expireUnpaidOrders(new Date(Date.now() + 49 * 60 * 60 * 1000).toISOString());
    expect((await call(orders, 'GET', created.json.id, { token: other })).json.status).toBe('expired');
    expect((await call(orders, 'PUT', `${created.json.id}/payment`, { token: other, body: proof() })).status).toBe(409);
  });

  it('stops new orders once the sale ends', async () => {
    const kit = (await readProduct('interview-kit'))!;
    await updateProduct('interview-kit', { ...kit, saleEndsAt: new Date(Date.now() - 1000).toISOString(), preorderUntil: null }, kit.updatedAt);
    expect((await call(orders, 'POST', '', { token: other, body: { productId: 'interview-kit' } })).json.error).toBe('not_open');
  });
});

describe('Pesanan list', () => {
  it('lists every order of the buyer, Portfolio Review requests included', async () => {
    await getClient().execute({
      sql: `INSERT INTO portfolio_reviews (id, mentee_user_id, mentor_id, project_id, status, source, snapshot, price, created_at, updated_at)
            VALUES ('rv_abcdefabcdef', 'u-buyer', 'agus', 'ewallet', 'payment_submitted', 'simulator', ?, 49000, ?, ?)`,
      args: [JSON.stringify({ projectId: 'ewallet', projectTitle: 'DompetKu', product: 'DompetKu', phases: [], takenAt: now }), now, now],
    });
    const list = await call(orders, 'GET', '', { token: buyer });
    const review = list.json.orders.find((o: { refType: string }) => o.refType === 'portfolio_review');
    expect(review).toMatchObject({ id: 'ord_abcdefabcdef', productId: 'portfolio-review', status: 'payment_submitted', amount: 49000, snapshot: { variantLabel: 'DompetKu' } });
    expect(list.json.orders.filter((o: { productId: string }) => o.productId === 'interview-kit')).toHaveLength(3); // refunded, cancelled, expired-window test
    // Review orders are paid and managed in the review flow.
    expect((await call(orders, 'POST', `admin/${review.id}/confirm`, { token: admin })).json.error).toBe('managed_elsewhere');
    const reviewDetail = await call(orders, 'GET', review.id, { token: buyer });
    expect(reviewDetail.json.item).toMatchObject({ kind: 'portfolio_review', reviewId: 'rv_abcdefabcdef', projectTitle: 'DompetKu', reviewStatus: 'payment_submitted' });

    await getClient().execute({ sql: "UPDATE portfolio_reviews SET status = 'in_review', payment_reviewed_at = ?, updated_at = ? WHERE id = 'rv_abcdefabcdef'", args: [now, new Date(Date.now() + 1000).toISOString()] });
    const after = await call(orders, 'GET', '', { token: buyer });
    expect(after.json.orders.find((o: { id: string }) => o.id === 'ord_abcdefabcdef').status).toBe('paid');
    const adminList = await call(orders, 'GET', 'admin', { token: admin, query: { product: 'portfolio-review' } });
    expect(adminList.json.orders).toHaveLength(1);
  });
});

describe('mentoring bookings in Pesanan', () => {
  it('mirrors a booking made for a plan, following its status, managed in Bookings', async () => {
    const db = getClient();
    const plan = await readProduct('mentoring-single');
    const insert = (id: string, productId: string | null, userId: string | null) => db.execute({
      sql: `INSERT INTO bookings (id, mentee_name, mentee_email, mentee_whatsapp, mentor_id, date, time, notes, status, topics, created_at, updated_at, mentee_user_id, product_id)
            VALUES (?, 'Rani', 'rani@example.com', '628123456789', 'agus', '2027-01-05', ?, 'notes', 'booked', '[]', ?, ?, ?, ?)`,
      args: [id, `1${id.slice(-1)}:00`, now, now, userId, productId],
    });
    await insert('M20270105ab1', 'mentoring-single', 'u-buyer');
    await insert('M20270105ab2', null, 'u-buyer'); // no plan: not an order
    await insert('M20270105ab3', 'mentoring-single', null); // guest-era booking: no account

    const list = await call(orders, 'GET', '', { token: buyer });
    const mirrored = list.json.orders.filter((o: { refType: string }) => o.refType === 'booking');
    expect(mirrored).toHaveLength(1);
    expect(mirrored[0]).toMatchObject({
      id: 'ord_bk_M20270105ab1', productId: 'mentoring-single', fulfillment: 'mentoring_booking',
      status: 'payment_submitted', amount: plan!.price, snapshot: { productName: plan!.name },
    });
    expect((await call(orders, 'POST', `admin/${mirrored[0].id}/confirm`, { token: admin })).json.error).toBe('managed_elsewhere');
    expect((await call(orders, 'POST', `${mirrored[0].id}/cancel`, { token: buyer })).status).not.toBe(200);
    const bookingDetail = await call(orders, 'GET', 'ord_bk_M20270105ab1', { token: buyer });
    expect(bookingDetail.json.item).toMatchObject({ kind: 'booking', bookingId: 'M20270105ab1', date: '2027-01-05', time: '11:00', bookingStatus: 'booked' });
    expect((await call(orders, 'GET', 'ord_bk_M20270105ab1', { token: other })).status).toBe(404);

    await db.execute({ sql: "UPDATE bookings SET status = 'completed', updated_at = ? WHERE id = 'M20270105ab1'", args: [new Date(Date.now() + 2000).toISOString()] });
    const after = await call(orders, 'GET', '', { token: buyer });
    const done = after.json.orders.find((o: { id: string }) => o.id === 'ord_bk_M20270105ab1');
    expect(done.status).toBe('fulfilled');
    expect(done.paidAt).toBeTruthy();

    // The admin changes the plan: the order follows it and takes the new name and price.
    const pack = await readProduct('mentoring-pack-3');
    await db.execute({ sql: "UPDATE bookings SET product_id = 'mentoring-pack-3', updated_at = ? WHERE id = 'M20270105ab1'", args: [new Date(Date.now() + 4000).toISOString()] });
    const moved = (await call(orders, 'GET', '', { token: buyer })).json.orders.find((o: { id: string }) => o.id === 'ord_bk_M20270105ab1');
    expect(moved).toMatchObject({ productId: 'mentoring-pack-3', amount: pack!.price, snapshot: { productName: pack!.name } });
    // The admin clears the plan: no longer a purchase, so no order.
    await db.execute({ sql: "UPDATE bookings SET product_id = NULL, updated_at = ? WHERE id = 'M20270105ab1'", args: [new Date(Date.now() + 6000).toISOString()] });
    const cleared = (await call(orders, 'GET', '', { token: buyer })).json.orders.filter((o: { refType: string }) => o.refType === 'booking');
    expect(cleared).toHaveLength(0);
  });
});

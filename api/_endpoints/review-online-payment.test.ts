// Online payment of a Portfolio Review through Mayar, end to end: the real
// review + payments handlers, the real store and schema on a throwaway SQLite
// file, and a fake Mayar API behind a stubbed fetch. Email is off.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'review-online-pay-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.MAYAR_API_KEY = 'mayar-test-key';
process.env.MAYAR_API_BASE = 'https://api.mayar.test/hl/v2';
process.env.MAYAR_WEBHOOK_TOKEN = 'hook-secret-123';
delete process.env.RESEND_API_KEY;

vi.mock('@vercel/blob', () => ({ BlobError: class BlobError extends Error {}, put: vi.fn(), get: vi.fn() }));

// ---- fake Mayar ----------------------------------------------------------------
interface FakePayment { id: string; transactionId: string; amount: number; status: 'unpaid' | 'paid' | 'closed'; body: Record<string, unknown> }
const mayar = new Map<string, FakePayment>();
const mayarCalls: { method: string; path: string; auth: string | null }[] = [];
let seq = 0;

const realFetch = globalThis.fetch;
vi.stubGlobal('fetch', async (input: string | URL, init: RequestInit = {}) => {
  const url = new URL(String(input));
  if (url.host !== 'api.mayar.test') return realFetch(input, init);
  const method = init.method ?? 'GET';
  const p = url.pathname.replace('/hl/v2', '');
  mayarCalls.push({ method, path: p, auth: (init.headers as Record<string, string>)?.Authorization ?? null });
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  if (method === 'POST' && p === '/payments/create') {
    seq += 1;
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    const fake: FakePayment = { id: `pr-${seq}-aaaa`, transactionId: `tx-${seq}-bbbb`, amount: body.amount as number, status: 'unpaid', body };
    mayar.set(fake.id, fake);
    return json(200, { statusCode: 200, messages: 'success', data: { id: fake.id, transactionId: fake.transactionId, link: `https://mentorqa.myr.id/pl/r${seq}` } });
  }
  const detail = p.match(/^\/payments\/([^/]+)$/);
  if (method === 'GET' && detail) {
    const fake = mayar.get(decodeURIComponent(detail[1]));
    if (!fake) return json(404, { statusCode: 404, messages: 'Not Found' });
    return json(200, { statusCode: 200, messages: 'success', data: { id: fake.id, amount: fake.amount, status: fake.status, transactions: [] } });
  }
  const close = p.match(/^\/payments\/([^/]+)\/close$/);
  if (method === 'POST' && close) {
    const fake = mayar.get(decodeURIComponent(close[1]));
    if (fake && fake.status === 'unpaid') fake.status = 'closed';
    return json(200, { statusCode: 200, messages: 'success' });
  }
  return json(404, { statusCode: 404, messages: 'unknown route' });
});

/** The learner pays on Mayar (even a closed link: a payment already in flight still lands). */
function payOnMayar(id: string, amount?: number) {
  const fake = mayar.get(id)!;
  fake.status = 'paid';
  if (amount !== undefined) fake.amount = amount;
}

const { default: handler } = await import('./portfolio-reviews');
const { default: paymentsHandler } = await import('./payments');
const { getClient, migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { expireUnpaid } = await import('../_lib/portfolioReviewStore');
const { loadSimulatorProject } = await import('../_lib/simulatorProjects');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any }
type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

async function call(method: string, route: string, opts: { token?: string; body?: unknown; query?: Record<string, string>; handler?: Handler } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean), ...(opts.query ?? {}) },
    headers: { host: 'www.mentorqa.com', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    send() { return res; },
    setHeader() { return res; },
  } as unknown as VercelResponse;
  await (opts.handler ?? handler)(req, res);
  return out;
}

const webhook = (payload: unknown, token = 'hook-secret-123') =>
  call('POST', `mayar/webhook/${token}`, { body: payload, handler: paymentsHandler });

const paidEvent = (fake: FakePayment, extra: Record<string, unknown> = {}) => ({
  event: 'payment.received',
  data: { id: fake.transactionId, transactionId: fake.transactionId, status: 'SUCCESS', transactionStatus: 'paid', amount: fake.amount, paymentMethod: 'QRIS', ...extra },
});

const now = new Date().toISOString();
let mentee = '';
let mentee2 = '';
let admin = '';
let mentor = '';

async function finishedProject(userId: string) {
  const project = (await loadSimulatorProject('ewallet'))!;
  const assignments: Record<string, unknown> = {};
  for (const a of project.phases.flatMap((p) => p.assignments)) {
    assignments[a.id] = {
      content: a.input.type === 'list' ? { items: [{ [a.input.fields[0].id]: 'Baris' }] } : a.input.type === 'link' ? { url: 'https://example.com' } : { text: 'Jawaban' },
      status: 'submitted', checkedRubric: a.rubric.map((r) => r.id), submittedAt: now, updatedAt: now,
    };
  }
  await getClient().execute({
    sql: 'INSERT INTO qa_simulator_progress (user_id, project_id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    args: [userId, 'ewallet', JSON.stringify({ assignments, updatedAt: now }), now, now],
  });
}

beforeAll(async () => {
  await migrate();
  const db = getClient();
  for (const [id, name, roles] of [['u-mentee', 'Rani Putri', ['mentee']], ['u-mentee2', 'Budi', ['mentee']], ['u-mentor', 'Agus Budiman', ['mentee', 'mentor']], ['u-admin', 'Admin', ['admin']]] as const) {
    await db.execute({
      sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [id, `sub-${id}`, `${id}@example.com`, name, JSON.stringify(roles), now, now],
    });
  }
  await db.execute({
    sql: `INSERT INTO mentors (id, user_id, name, whatsapp, bio, expertise, work_experience, schedule, verification_status, submitted_at, created_at, updated_at)
          VALUES ('agus', 'u-mentor', 'Agus Budiman', '628', 'QA Lead', '[]', '[]', '{}', 'verified', ?, ?, ?)`,
    args: [now, now, now],
  });
  await finishedProject('u-mentee');
  await finishedProject('u-mentee2');
  mentee = (await signSession('test-secret', 'u-mentee', ['mentee'])).token;
  mentee2 = (await signSession('test-secret', 'u-mentee2', ['mentee'])).token;
  mentor = (await signSession('test-secret', 'u-mentor', ['mentee', 'mentor'])).token;
  admin = (await signSession('test-secret', 'u-admin', ['admin'])).token;
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
});

describe('online payment of a portfolio review', () => {
  let reviewId = '';
  let first: FakePayment;

  it('opens requests with online payment alone (no transfer method)', async () => {
    const settings = { prices: { ewallet: 79000 }, paymentMethods: [], mentors: [{ mentorId: 'agus', quota: 5 }], onlinePayment: true };
    const saved = await call('PUT', 'settings', { token: admin, body: { settings, expectedUpdatedAt: null } });
    expect(saved.status).toBe(200);
    expect(saved.json).toMatchObject({ onlineAvailable: true, settings: { onlinePayment: true } });
    const offer = await call('GET', 'offer', { token: mentee, query: { project: 'ewallet' } });
    expect(offer.json).toMatchObject({ open: true, onlinePayment: true, paymentMethods: [] });
  });

  it('hands out one Mayar checkout per request and reuses it', async () => {
    const created = await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'agus' } });
    expect(created.status).toBe(201);
    reviewId = created.json.id;

    const checkout = await call('POST', `${reviewId}/checkout`, { token: mentee });
    expect(checkout.status).toBe(200);
    expect(checkout.json.url).toBe('https://mentorqa.myr.id/pl/r1');
    first = mayar.get('pr-1-aaaa')!;
    // The server sets the price, expiry = the request's 48h window, return link to the review.
    expect(first.body).toMatchObject({ amount: 79000, email: 'u-mentee@example.com', redirectUrl: `https://www.mentorqa.com/dashboard/reviews/${reviewId}?bayar=selesai` });
    expect(Date.parse(first.body.expiredAt as string) - Date.parse(created.json.createdAt)).toBe(48 * 3600 * 1000);
    expect(mayarCalls[0].auth).toBe('Bearer mayar-test-key');

    const again = await call('POST', `${reviewId}/checkout`, { token: mentee });
    expect(again.json.url).toBe(checkout.json.url);
    expect(mayarCalls.filter((c) => c.path === '/payments/create')).toHaveLength(1);

    const detail = await call('GET', reviewId, { token: mentee });
    expect(detail.json.onlineCheckout).toMatchObject({ url: checkout.json.url });
    // Nobody else can open a checkout for it.
    expect((await call('POST', `${reviewId}/checkout`, { token: mentee2 })).status).toBe(404);
  });

  it('stays unpaid until Mayar says paid', async () => {
    const sync = await call('POST', `${reviewId}/checkout/sync`, { token: mentee });
    expect(sync.json).toMatchObject({ outcome: 'unpaid', review: { status: 'awaiting_payment' } });
  });

  it('refuses a webhook with a wrong token and ignores other events', async () => {
    expect((await webhook(paidEvent(first), 'wrong-token')).status).toBe(404);
    const reminder = await webhook({ event: 'payment.reminder', data: { id: first.transactionId } });
    expect(reminder.json).toMatchObject({ ok: true, ignored: 'payment.reminder' });
  });

  it('never trusts the webhook alone: a fake "paid" or a short payment changes nothing', async () => {
    // Webhook claims paid, Mayar still says unpaid.
    expect((await webhook(paidEvent(first))).json).toMatchObject({ outcome: 'unpaid' });
    payOnMayar(first.id, 50000);
    expect((await webhook(paidEvent(first))).json).toMatchObject({ outcome: 'unpaid' });
    expect((await call('GET', reviewId, { token: mentee })).json.status).toBe('awaiting_payment');
  });

  it('settles on the webhook: straight to the mentor queue, once', async () => {
    payOnMayar(first.id, 79000);
    const hook = await webhook(paidEvent(first));
    expect(hook.json).toMatchObject({ ok: true, outcome: 'fulfilled' });

    const detail = await call('GET', reviewId, { token: mentee });
    expect(detail.json).toMatchObject({ status: 'submitted', hasPaymentProof: false, paymentMethod: { kind: 'online', name: 'QRIS' } });
    expect(detail.json.slaDueAt).toBeTruthy();
    expect(detail.json.onlineCheckout).toBeUndefined();

    expect((await webhook(paidEvent(first))).json).toMatchObject({ outcome: 'already_fulfilled' });
    const queue = await call('GET', 'queue', { token: mentor });
    expect(queue.json.items.map((r: { id: string }) => r.id)).toContain(reviewId);
    // The mentor never sees how it was paid.
    expect(queue.json.items[0].paymentMethod).toBeNull();

    const list = await call('GET', 'admin', { token: admin });
    expect(list.json.items.find((r: { id: string }) => r.id === reviewId).onlinePayment).toMatchObject({ amount: 79000, method: 'QRIS', needsRefund: false });
    // A paid review can't open another checkout.
    expect((await call('POST', `${reviewId}/checkout`, { token: mentee })).json.error).toBe('invalid_status');
  });

  it('a payment that lands after the learner cancelled is flagged for a refund', async () => {
    const created = await call('POST', '', { token: mentee2, body: { projectId: 'ewallet', mentorId: 'agus' } });
    const id = created.json.id;
    await call('POST', `${id}/checkout`, { token: mentee2 });
    const fake = [...mayar.values()].at(-1)!;
    expect((await call('POST', `${id}/cancel`, { token: mentee2 })).status).toBe(200);
    // Cancelling closes the Mayar link.
    expect(mayarCalls.some((c) => c.path === `/payments/${fake.id}/close`)).toBe(true);

    payOnMayar(fake.id);
    expect((await webhook(paidEvent(fake))).json).toMatchObject({ outcome: 'needs_refund' });
    expect((await call('GET', id, { token: mentee2 })).json.status).toBe('cancelled');
    const list = await call('GET', 'admin', { token: admin });
    expect(list.json.items.find((r: { id: string }) => r.id === id).onlinePayment).toMatchObject({ needsRefund: true });
  });

  it('revives a request that expired while the learner was paying (found by the poll)', async () => {
    const created = await call('POST', '', { token: mentee2, body: { projectId: 'ewallet', mentorId: 'agus' } });
    const id = created.json.id;
    await call('POST', `${id}/checkout`, { token: mentee2 });
    const fake = [...mayar.values()].at(-1)!;
    await expireUnpaid(new Date(Date.now() + 49 * 3600 * 1000).toISOString());
    expect((await call('GET', id, { token: mentee2 })).json.status).toBe('expired');

    payOnMayar(fake.id);
    // No webhook (or ids we couldn't map): the learner's poll settles it.
    expect((await webhook({ event: 'payment.received', data: { id: 'unknown-id-999' } })).json).toMatchObject({ matched: false });
    const sync = await call('POST', `${id}/checkout/sync`, { token: mentee2 });
    expect(sync.json).toMatchObject({ outcome: 'fulfilled', review: { status: 'submitted', paymentMethod: { kind: 'online', name: 'Pembayaran online' } } });
  });

  it('never settles a non-review payment through the review webhook path', async () => {
    await getClient().execute({
      sql: `INSERT INTO payments (id, user_id, purpose, ref_id, amount, status, provider, provider_payment_id, provider_tx_id, checkout_url, expires_at, created_at, updated_at)
            VALUES ('pay_orderonline1', 'u-mentee', 'order', 'ord_abcdefabcdef12', 79000, 'pending', 'mayar', 'mayar-order-1', 'tx-order-1', 'https://mayar.test/x', ?, ?, ?)`,
      args: [new Date(Date.now() + 3600_000).toISOString(), now, now],
    });
    const hook = await webhook({ event: 'payment.received', data: { id: 'tx-order-1', transactionId: 'tx-order-1', status: 'SUCCESS', amount: 79000 } });
    expect(hook.status).toBe(200);
    expect(hook.json).toMatchObject({ matched: true, ignored: 'unsupported_purpose' });
    const row = await getClient().execute({ sql: "SELECT status FROM payments WHERE id = 'pay_orderonline1'", args: [] });
    expect(row.rows[0].status).toBe('pending');
  });

  it('offers no online payment when the gateway is not configured', async () => {
    delete process.env.MAYAR_API_KEY;
    try {
      const offer = await call('GET', 'offer', { token: mentee, query: { project: 'ewallet' } });
      // Online was the only way to pay: requests close.
      expect(offer.json).toMatchObject({ open: false, onlinePayment: false });
      expect((await call('GET', 'settings', { token: admin })).json.onlineAvailable).toBe(false);
    } finally {
      process.env.MAYAR_API_KEY = 'mayar-test-key';
    }
  });
});

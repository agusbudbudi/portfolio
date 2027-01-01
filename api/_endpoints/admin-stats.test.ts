// Admin Insights endpoint through the real handler, store and schema
// (migrate()) on a throwaway SQLite file.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'admin-stats-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';

const { default: handler } = await import('./admin-stats');
const { migrate, getClient } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { upsertUserByGoogleSub } = await import('../_lib/userStore');
const { loadAdminStats } = await import('../_lib/adminStatsStore');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any; headers: Record<string, string> }

async function call(route: string, opts: { token?: string; query?: Record<string, string>; method?: string } = {}): Promise<Result> {
  const req = {
    method: opts.method ?? 'GET',
    query: { path: route.split('/').filter(Boolean), ...opts.query },
    headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined, headers: {} };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    setHeader(name: string, value: string) { out.headers[name.toLowerCase()] = value; return res; },
  } as unknown as VercelResponse;
  await handler(req, res);
  return out;
}

let adminToken = '';
let memberToken = '';

beforeAll(async () => {
  await migrate();
  const admin = await upsertUserByGoogleSub({ googleSub: 'sub-admin', email: 'admin@example.com', name: 'Admin', avatarUrl: null });
  await getClient().execute({ sql: `UPDATE users SET roles = '["admin"]' WHERE id = ?`, args: [admin.id] });
  adminToken = (await signSession('test-secret', admin.id, ['admin'])).token;
  const member = await upsertUserByGoogleSub({ googleSub: 'sub-ani', email: 'ani@example.com', name: 'Ani', avatarUrl: null });
  memberToken = (await signSession('test-secret', member.id, member.roles)).token;

  const old = new Date(Date.now() - 3 * 86_400_000).toISOString();
  await getClient().execute({
    sql: `INSERT INTO bookings (id, mentee_name, mentee_email, mentee_whatsapp, mentor_id, date, time, notes, status, topics, created_at, updated_at)
          VALUES ('b1', 'Ani', 'ani@example.com', '0812', 'm1', '2099-01-01', '19:00', '', 'booked', '[]', ?, ?)`,
    args: [old, old],
  });
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('admin-stats', () => {
  it('is admin only', async () => {
    expect((await call('actions')).status).toBe(401);
    expect((await call('actions', { token: memberToken })).status).toBe(401);
    expect((await call('', { token: memberToken })).status).toBe(401);
  });

  it('rejects unknown routes, methods and ranges', async () => {
    expect((await call('nope', { token: adminToken })).status).toBe(404);
    expect((await call('', { token: adminToken, method: 'POST' })).status).toBe(405);
    expect((await call('', { token: adminToken, query: { range: '14' } })).status).toBe(400);
  });

  it('waits with pre-orders until the delivery date', async () => {
    const at = new Date().toISOString();
    const product = (id: string, deliveryDate: string | null) => ({
      sql: `INSERT INTO products (id, name, offer, fulfillment, status, price, delivery_date, created_at, updated_at)
            VALUES (?, 'Kit', 'kit', 'digital_delivery', 'active', 79000, ?, ?, ?)`,
      args: [id, deliveryDate, at, at],
    });
    const paidOrder = (id: string, productId: string) => ({
      sql: `INSERT INTO orders (id, user_id, product_id, offer, fulfillment, snapshot, amount, status, paid_at, created_at, updated_at)
            VALUES (?, 'u', ?, 'kit', 'digital_delivery', '{}', 79000, 'paid', ?, ?, ?)`,
      args: [id, productId, at, at, at],
    });
    await getClient().batch([
      product('kit-later', '2999-01-01'), product('kit-now', '2020-01-01'),
      paidOrder('o1', 'kit-later'), paidOrder('o2', 'kit-now'),
    ], 'write');
    const res = await call('actions', { token: adminToken });
    expect(res.json.counts.ordersToDeliver).toBe(1);
    await getClient().execute("DELETE FROM orders WHERE id IN ('o1', 'o2')");
  });

  it('counts what needs action', async () => {
    const res = await call('actions', { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.json.counts).toMatchObject({ staleBookings: 1, orderProofs: 0, reviewProofs: 0, refunds: 0, pendingMentors: 0 });
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('computes stats once, then serves the snapshot', async () => {
    const first = await call('', { token: adminToken, query: { range: '30' } });
    expect(first.status).toBe(200);
    expect(first.headers['x-stats-cache']).toBe('miss');
    expect(first.json.range).toBe(30);
    expect(first.json.kpis.newUsers.current).toBe(1); // the admin is staff, not a learner

    const second = await call('', { token: adminToken, query: { range: '30' } });
    expect(second.headers['x-stats-cache']).toBe('fresh');
    expect(second.json.generatedAt).toBe(first.json.generatedAt);

    const refreshed = await call('', { token: adminToken, query: { range: '30', fresh: '1' } });
    expect(refreshed.headers['x-stats-cache']).toBe('refresh');
  });

  it('serves a stale snapshot at once and recomputes it', async () => {
    const later = Date.now() + 11 * 60 * 1000;
    const stale = await loadAdminStats(30, { now: later });
    expect(stale.cache).toBe('stale');
    // The background recompute is in flight; a refresh joins it instead of starting another.
    const joined = await loadAdminStats(30, { fresh: true });
    expect(Date.parse(joined.stats.generatedAt)).toBeGreaterThanOrEqual(Date.parse(stale.stats.generatedAt));
  });

  it('trusts the current roles of the account, not those in the token', async () => {
    const { forgetSessionRoles } = await import('../_lib/auth');
    const user = await upsertUserByGoogleSub({ googleSub: 'sub-ex-admin', email: 'ex@example.com', name: 'Ex Admin', avatarUrl: null });
    await getClient().execute({ sql: `UPDATE users SET roles = '["admin"]' WHERE id = ?`, args: [user.id] });
    const token = (await signSession('test-secret', user.id, ['admin'])).token;
    expect((await call('actions', { token })).status).toBe(200);

    // Admin role removed in the database: the same, still unexpired token stops working.
    await getClient().execute({ sql: `UPDATE users SET roles = '["mentee"]' WHERE id = ?`, args: [user.id] });
    forgetSessionRoles(user.id);
    expect((await call('actions', { token })).status).toBe(401);

    // A validly signed token for an account that does not exist.
    const ghost = (await signSession('test-secret', 'no-such-user', ['admin'])).token;
    expect((await call('actions', { token: ghost })).status).toBe(401);
  });
});

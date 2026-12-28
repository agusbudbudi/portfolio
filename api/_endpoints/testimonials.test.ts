// Testimonials through the real handler, store and schema on a throwaway SQLite file.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Testimonial } from '../../src/types/testimonial';

const dir = mkdtempSync(path.join(tmpdir(), 'testimonials-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';

const { default: handler } = await import('./testimonials');
const { signSession } = await import('../_lib/auth');
const { upsertUserByGoogleSub } = await import('../_lib/userStore');
const { getClient, migrate } = await import('../_lib/turso');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any }

async function call(method: string, route: string, opts: { token?: string; body?: unknown; ip?: string; version?: string } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean) },
    headers: { 'x-real-ip': opts.ip ?? '10.0.0.1', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...(opts.version ? { 'x-testimonial-updated-at': opts.version } : {}) },
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    end() { return res; },
    setHeader() { return res; },
  } as unknown as VercelResponse;
  await handler(req, res);
  return out;
}

const valid = { rating: 5, text: 'Materinya runtut dan langsung bisa dipraktikkan.', consent: true };
let member = '';
let admin = '';
const list = async (): Promise<Testimonial[]> => (await call('GET', 'admin', { token: admin })).json.testimonials;

beforeAll(async () => {
  await migrate();
  const user = await upsertUserByGoogleSub({ googleSub: 'sub-1', email: 'rina@example.com', name: 'Rina Pratama', avatarUrl: 'https://lh3.googleusercontent.com/a/rina' });
  member = (await signSession('test-secret', user.id, ['mentee'])).token;
  admin = (await signSession('test-secret', 'admin-id', ['admin'])).token;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('testimonials', () => {
  it('stores guests as separate pending rows without an email', async () => {
    for (const name of ['Dina', 'Raka']) {
      const res = await call('POST', '', { body: { ...valid, name, email: 'spoof@example.com', source: 'email' } });
      expect(res.status).toBe(201);
    }
    const rows = await list();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ userId: null, email: null, avatarUrl: null, status: 'pending', source: 'email', consent: true });
  });

  it('rejects invalid input per field', async () => {
    const res = await call('POST', '', { body: { rating: 6, text: 'pendek', name: '' } });
    expect(res.status).toBe(400);
    expect(Object.keys(res.json.fields).sort()).toEqual(['name', 'rating', 'text']);
  });

  it('uses the account name and email, and replaces the previous one as pending', async () => {
    expect((await call('POST', '', { token: member, body: { ...valid, name: 'Orang Lain' } })).status).toBe(201);
    let mine = (await list()).filter((t) => t.userId);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ name: 'Rina Pratama', email: 'rina@example.com', avatarUrl: 'https://lh3.googleusercontent.com/a/rina' });
    const seen = mine[0];
    expect((await call('PATCH', `admin/${seen.id}`, { token: admin, body: { status: 'approved', updatedAt: seen.updatedAt } })).status).toBe(200);

    await call('POST', '', { token: member, body: { ...valid, text: 'Isi baru yang belum pernah ditinjau admin.' } });
    mine = (await list()).filter((t) => t.userId);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ id: seen.id, status: 'pending', text: 'Isi baru yang belum pernah ditinjau admin.' });

    // The admin still has the old text on screen.
    const stale = await call('PATCH', `admin/${seen.id}`, { token: admin, body: { status: 'approved', updatedAt: seen.updatedAt } });
    expect(stale.status).toBe(409);
  });

  it('puts only approved, switched-on ones on the landing page, without private data', async () => {
    const mine = async () => (await list()).find((t) => t.userId)!;
    const change = async (body: object) => {
      const row = await mine();
      return call('PATCH', `admin/${row.id}`, { token: admin, body: { ...body, updatedAt: row.updatedAt } });
    };
    const landing = async () => (await call('GET', '')).json.testimonials;

    expect((await change({ showOnLanding: true })).json.error).toBe('not_approved');
    const sentAt = (await mine()).createdAt;
    expect((await change({ status: 'approved' })).json.showOnLanding).toBe(false);
    expect(await landing()).toEqual([]);
    expect((await change({ showOnLanding: true })).status).toBe(200);
    expect((await mine()).createdAt).toBe(sentAt);
    expect(await landing()).toEqual([{
      name: 'Rina Pratama', avatarUrl: 'https://lh3.googleusercontent.com/a/rina', role: null, rating: 5,
      text: 'Isi baru yang belum pernah ditinjau admin.',
    }]);

    // Hiding switches it off for good; approving again doesn't bring it back by itself.
    await change({ status: 'hidden' });
    expect((await change({ status: 'approved' })).json.showOnLanding).toBe(false);

    // So does sending a new text.
    await change({ showOnLanding: true });
    await call('POST', '', { token: member, body: valid });
    expect(await landing()).toEqual([]);
    expect(await mine()).toMatchObject({ status: 'pending', showOnLanding: false });
  });

  it('never approves without consent', async () => {
    await call('POST', '', { body: { ...valid, name: 'Sinta', consent: false } });
    const row = (await list()).find((t) => t.name === 'Sinta')!;
    const res = await call('PATCH', `admin/${row.id}`, { token: admin, body: { status: 'approved', updatedAt: row.updatedAt } });
    expect(res.status).toBe(400);
    expect(res.json.error).toBe('no_consent');
  });

  it('can hide one without consent and bring it back to pending', async () => {
    const setStatus = async (status: string) => {
      const row = (await list()).find((t) => t.name === 'Sinta')!;
      return call('PATCH', `admin/${row.id}`, { token: admin, body: { status, updatedAt: row.updatedAt } });
    };
    expect((await setStatus('hidden')).json.status).toBe('hidden');
    expect((await setStatus('pending')).json.status).toBe('pending');
  });

  it('refuses a bad token instead of treating it as a guest', async () => {
    expect((await call('POST', '', { token: 'expired', body: { ...valid, name: 'Dina' } })).status).toBe(401);
  });

  it('keeps the admin routes to admins', async () => {
    expect((await call('GET', 'admin')).status).toBe(401);
    expect((await call('GET', 'admin', { token: member })).status).toBe(401);
    expect((await call('DELETE', 'admin/x', { token: member })).status).toBe(401);
  });

  it('drops bot submissions silently', async () => {
    const before = (await list()).length;
    expect((await call('POST', '', { body: { ...valid, name: 'Bot', trap: 'http://spam.example' } })).status).toBe(201);
    expect(await list()).toHaveLength(before);
  });

  it('limits guests per IP without storing the IP', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await call('POST', '', { ip: '203.0.113.9', body: { ...valid, name: 'Dina' } })).status);
    expect(statuses.slice(0, 10).every((s) => s === 201)).toBe(true);
    expect(statuses[10]).toBe(429);
    const keys = (await getClient().execute('SELECT key FROM rate_limits')).rows.map((r) => r.key as string);
    expect(keys.some((k) => k.includes('203.0.113.9'))).toBe(false);
  });

  it('deletes only the version the admin saw', async () => {
    const seen = (await list()).find((t) => t.userId)!;
    await call('POST', '', { token: member, body: { ...valid, text: 'Versi yang dikirim setelah admin membuka tab.' } });
    expect((await call('DELETE', `admin/${seen.id}`, { token: admin, version: seen.updatedAt })).status).toBe(409);
    const row = (await list()).find((t) => t.userId)!;
    expect((await call('DELETE', `admin/${row.id}`, { token: admin, version: row.updatedAt })).status).toBe(204);
    expect((await list()).some((t) => t.id === row.id)).toBe(false);
  });
});

// API access matrix for community membership, against a throwaway SQLite file.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from './community';
import { signSession } from '../_lib/auth';
import { getClient } from '../_lib/turso';
import { upsertUserByGoogleSub } from '../_lib/userStore';

const dir = mkdtempSync(join(tmpdir(), 'community-'));
const secret = 'test-secret';
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};

async function call(method: string, path: string[], who?: string, body?: unknown) {
  const out: { status: number; body: Record<string, unknown> } = { status: 0, body: {} };
  const res = {
    setHeader: () => res,
    status: (code: number) => { out.status = code; return res; },
    json: (data: Record<string, unknown>) => { out.body = data; return res; },
  };
  const headers = who ? { authorization: `Bearer ${tokens[who]}` } : {};
  await handler({ method, query: { path }, headers, body } as unknown as VercelRequest, res as unknown as VercelResponse);
  return out;
}

const join_ = (who: string) => call('POST', ['join'], who, { answer: 'Junior QA, mau diskusi API.', acceptGuidelines: true });
const act = (who: string, action: string) => call('PATCH', ['members'], 'admin', { userId: ids[who], action });
const ageDecision = (who: string, days: number) =>
  getClient().execute({
    sql: 'UPDATE community_members SET decided_at = ? WHERE user_id = ?',
    args: [new Date(Date.now() - days * 86_400_000).toISOString(), ids[who]],
  });

beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db')}`;
  process.env.TURSO_AUTH_TOKEN = 'unused';
  process.env.SESSION_SECRET = secret;
  delete process.env.TELEGRAM_BOT_TOKEN;
  for (const who of ['admin', 'ani', 'budi']) {
    const user = await upsertUserByGoogleSub({ googleSub: who, email: `${who}@example.com`, name: who });
    ids[who] = user.id;
    tokens[who] = (await signSession(secret, user.id, who === 'admin' ? ['admin'] : ['mentee'])).token;
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('community membership API', () => {
  it('hides everything from non-admins while visibility is admin', async () => {
    expect((await call('GET', [], 'ani')).body).toEqual({ visible: false });
    expect((await join_('ani')).status).toBe(404);
    expect((await call('GET', [], 'admin')).body).toMatchObject({ visible: true, status: 'approved', visibility: 'admin' });
  });

  it('requires a session, and the admin role for admin routes', async () => {
    expect((await call('GET', [])).status).toBe(401);
    expect((await call('GET', ['members'], 'ani')).status).toBe(401);
    expect((await call('PATCH', [], 'ani', { visibility: 'public' })).status).toBe(401);
  });

  it('validates the join request', async () => {
    await call('PATCH', [], 'admin', { visibility: 'public' });
    expect((await call('POST', ['join'], 'ani', { answer: 'Junior QA, mau diskusi.' })).status).toBe(400);
    expect((await call('POST', ['join'], 'ani', { answer: 'halo', acceptGuidelines: true })).status).toBe(400);
  });

  it('goes request → pending → approved → left, without leaking admin fields', async () => {
    const pending = await join_('ani');
    expect(pending.body).toMatchObject({ status: 'pending', memberCount: null, pendingCount: null, visibility: null });
    expect((await join_('ani')).status).toBe(409);
    expect((await call('POST', ['leave'], 'ani')).status).toBe(409);

    expect((await act('ani', 'approve')).status).toBe(200);
    expect((await act('ani', 'approve')).status).toBe(409);
    expect((await call('GET', [], 'ani')).body).toMatchObject({ status: 'approved', memberCount: 1, seen: false });
    expect((await call('POST', ['read'], 'ani')).body).toMatchObject({ seen: true });

    expect((await call('POST', ['leave'], 'ani')).body).toMatchObject({ status: 'left', canRequestAt: null });
    expect((await join_('ani')).body).toMatchObject({ status: 'pending' });
  });

  it('makes a rejected user wait 7 days', async () => {
    await act('ani', 'reject');
    expect((await call('GET', [], 'ani')).body.canRequestAt).not.toBeNull();
    expect((await join_('ani')).status).toBe(409);
    await ageDecision('ani', 8);
    expect((await join_('ani')).body).toMatchObject({ status: 'pending' });
  });

  it('lets a pending user cancel: a former member goes back to left, a newcomer to nothing', async () => {
    expect((await call('DELETE', ['join'], 'ani')).body).toMatchObject({ status: 'left' });
    await join_('budi');
    expect((await call('DELETE', ['join'], 'budi')).body).toMatchObject({ status: null });
  });

  it('bans from the queue, and unban reopens requests', async () => {
    await join_('budi');
    await act('budi', 'ban');
    expect((await call('GET', [], 'budi')).body).toMatchObject({ status: 'banned', memberCount: null });
    expect((await join_('budi')).status).toBe(409);
    await act('budi', 'unban');
    expect((await join_('budi')).body).toMatchObject({ status: 'pending' });
  });

  it('limits join requests to 3 a day', async () => {
    // ani has used all three: first request, after leaving, after the cooldown.
    expect((await join_('ani')).status).toBe(429);
  });
});

// Mute, report, ban-with-messages and the purge job, on a throwaway SQLite file.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from './community';
import { signSession } from '../_lib/auth';
import { getClient } from '../_lib/turso';
import { upsertUserByGoogleSub } from '../_lib/userStore';
import { applyMemberAction, saveJoinRequest, writeVisibility } from '../_lib/communityStore';
import { notifyAdmin } from '../_lib/telegram';
import type { CommunityMessage, CommunityReport } from '../../src/types/community';

vi.mock('../_lib/telegram.js', () => ({ notifyAdmin: vi.fn() }));

const dir = mkdtempSync(join(tmpdir(), 'community-mod-'));
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};

interface Body {
  message: CommunityMessage;
  messages: CommunityMessage[];
  reports: CommunityReport[];
  mutedUntil: string | null;
  reportCount: number;
  memberCount: number;
  unreadCount: number;
  purged: number;
}

async function call(method: string, path: string[], who?: string, body?: unknown, authorization?: string) {
  const out = { status: 0, body: {} as Body };
  const res = {
    setHeader: () => res,
    status: (code: number) => { out.status = code; return res; },
    json: (data: Body) => { out.body = data; return res; },
  };
  const headers = { authorization: authorization ?? (who ? `Bearer ${tokens[who]}` : undefined) };
  await handler({ method, query: { path }, headers, body } as unknown as VercelRequest, res as unknown as VercelResponse);
  return out;
}

let n = 0;
const send = (who: string, body: string) => call('POST', ['messages'], who, { body, clientId: `mod-${++n}-xxxxx` });
const report = (who: string, id: number, reason = 'Spam') => call('POST', ['messages', String(id), 'report'], who, { reason });
const member = (action: string, who: string, extra: Record<string, unknown> = {}) =>
  call('PATCH', ['members'], 'admin', { userId: ids[who], action, ...extra });
const body = async (id: number) =>
  (await getClient().execute({ sql: 'SELECT body FROM community_messages WHERE id = ?', args: [id] })).rows[0].body;

beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db')}`;
  process.env.TURSO_AUTH_TOKEN = 'unused';
  process.env.SESSION_SECRET = 'test-secret';
  await writeVisibility('public');
  for (const who of ['admin', 'ani', 'budi']) {
    const user = await upsertUserByGoogleSub({ googleSub: who, email: `${who}@example.com`, name: who });
    ids[who] = user.id;
    tokens[who] = (await signSession('test-secret', user.id, who === 'admin' ? ['admin'] : ['mentee'])).token;
    if (who !== 'admin') {
      await saveJoinRequest(user.id, 'Junior QA, mau diskusi.', null);
      await applyMemberAction(user.id, 'approve', 'seed');
    }
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('admin in the group', () => {
  it('counts toward total members and tracks its own unread', async () => {
    await getClient().execute({ sql: 'UPDATE users SET roles = ? WHERE id = ?', args: ['["admin"]', ids.admin] });
    expect((await call('GET', [], 'ani')).body.memberCount).toBe(3);

    const sent = (await send('ani', 'untuk admin')).body.message;
    await send('admin', 'balasan admin');
    const info = () => call('GET', [], 'admin');
    expect((await info()).body.unreadCount).toBe(1);
    await call('POST', ['read'], 'admin', { lastReadId: sent.id });
    expect((await info()).body.unreadCount).toBe(0);
    // The read position never moves backwards.
    await call('POST', ['read'], 'admin', { lastReadId: 1 });
    expect((await info()).body.unreadCount).toBe(0);
  });
});

describe('mute', () => {
  it('blocks sending but not reading, and lifts again', async () => {
    expect((await member('mute', 'ani', { hours: 5 })).status).toBe(400);
    expect((await member('mute', 'ani', { hours: 1 })).status).toBe(200);
    expect((await send('ani', 'halo')).status).toBe(403);
    const list = await call('GET', ['messages'], 'ani');
    expect(list.status).toBe(200);
    expect(list.body.mutedUntil).not.toBeNull();
    expect((await call('GET', [], 'ani')).body.mutedUntil).not.toBeNull();
    await member('unmute', 'ani');
    expect((await send('ani', 'halo')).status).toBe(200);
  });

  it('is admin only', async () => {
    expect((await call('PATCH', ['members'], 'budi', { userId: ids.ani, action: 'mute', hours: 1 })).status).toBe(401);
  });
});

describe('reports', () => {
  it('takes one report per member and pings the admin once', async () => {
    const message = (await send('ani', 'promo murah')).body.message;
    vi.mocked(notifyAdmin).mockClear();
    expect((await report('ani', message.id)).status).toBe(400);
    expect((await report('budi', message.id, ' ')).status).toBe(400);
    expect((await report('budi', message.id)).status).toBe(200);
    expect((await report('budi', message.id)).status).toBe(200);
    expect(notifyAdmin).toHaveBeenCalledTimes(1);
    expect(vi.mocked(notifyAdmin).mock.calls[0][0]).not.toContain('promo');
    expect((await call('GET', [], 'admin')).body.reportCount).toBe(1);
    expect((await call('GET', ['reports'], 'budi')).status).toBe(401);
  });

  it('lets the admin delete the message, which closes the report', async () => {
    const [open] = (await call('GET', ['reports'], 'admin')).body.reports;
    expect(open).toMatchObject({ body: 'promo murah', authorName: 'ani', reporterName: 'budi', reason: 'Spam' });
    expect((await call('PATCH', ['reports'], 'admin', { reportId: open.id, action: 'delete' })).body.reports).toEqual([]);
    expect((await call('PATCH', ['reports'], 'admin', { reportId: open.id, action: 'delete' })).status).toBe(409);
    const seen = (await call('GET', ['messages'], 'budi')).body.messages.find((m) => m.id === open.messageId);
    expect(seen).toMatchObject({ body: '', deletedBy: 'admin' });
  });

  it('can be dismissed without touching the message', async () => {
    const message = (await send('ani', 'biasa saja')).body.message;
    await report('budi', message.id);
    const [open] = (await call('GET', ['reports'], 'admin')).body.reports;
    expect((await call('PATCH', ['reports'], 'admin', { reportId: open.id, action: 'dismiss' })).body.reports).toEqual([]);
    expect(await body(message.id)).toBe('biasa saja');
  });
});

describe('purge job', () => {
  const age = (id: number) =>
    getClient().execute({
      sql: 'UPDATE community_messages SET deleted_at = ? WHERE id = ?',
      args: [new Date(Date.now() - 31 * 86_400_000).toISOString(), id],
    });
  const purge = (authorization?: string) => call('GET', ['cron', 'purge'], undefined, undefined, authorization);

  it('is closed without the secret', async () => {
    delete process.env.CRON_SECRET;
    expect((await purge('Bearer undefined')).status).toBe(401);
    process.env.CRON_SECRET = 'cron-test';
    expect((await purge('Bearer salah')).status).toBe(401);
  });

  it('erases old deleted text, keeping recent and still-reported messages', async () => {
    const old = (await send('ani', 'lama')).body.message;
    const recent = (await send('ani', 'baru')).body.message;
    const disputed = (await send('ani', 'dilaporkan')).body.message;
    await report('budi', disputed.id);
    for (const m of [old, recent, disputed]) await call('DELETE', ['messages', String(m.id)], 'ani');
    await age(old.id);
    await age(disputed.id);
    expect((await purge('Bearer cron-test')).body.purged).toBe(1);
    expect(await body(old.id)).toBe('');
    expect(await body(recent.id)).toBe('baru');
    expect(await body(disputed.id)).toBe('dilaporkan');
  });
});

describe('ban', () => {
  it('can hide everything the user sent', async () => {
    await send('budi', 'satu');
    await send('budi', 'dua');
    await member('ban', 'budi', { deleteMessages: true });
    const mine = (await call('GET', ['messages'], 'ani')).body.messages.filter((m) => m.author.id === ids.budi);
    expect(mine.length).toBe(2);
    expect(mine.every((m) => m.deletedBy === 'admin' && m.body === '')).toBe(true);
  });
});

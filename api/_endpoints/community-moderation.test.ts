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
  rev: number;
  reports: CommunityReport[];
  mutedUntil: string | null;
  reportCount: number;
  memberCount: number;
  unreadCount: number;
  pinned: CommunityMessage | null;
  firstUnreadId: number | null;
  latestId: number;
  rejectionReason: string | null;
  purged: number;
}

async function call(
  method: string,
  path: string[],
  who?: string,
  body?: unknown,
  authorization?: string,
  query: Record<string, string> = {},
) {
  const out = { status: 0, body: {} as Body };
  const res = {
    setHeader: () => res,
    status: (code: number) => { out.status = code; return res; },
    json: (data: Body) => { out.body = data; return res; },
  };
  const headers = { authorization: authorization ?? (who ? `Bearer ${tokens[who]}` : undefined) };
  await handler({ method, query: { ...query, path }, headers, body } as unknown as VercelRequest, res as unknown as VercelResponse);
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

    // The avatar stack: newest join first, name and photo only.
    await getClient().execute({ sql: 'UPDATE community_members SET decided_at = ? WHERE user_id = ?', args: ['2020-01-01T00:00:00.000Z', ids.budi] });
    expect((await call('GET', [], 'ani')).body.recentMembers).toEqual([
      { name: 'ani', avatarUrl: null },
      { name: 'budi', avatarUrl: null },
    ]);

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

describe('pin', () => {
  const pinned = async () => (await call('GET', ['messages'], 'ani')).body.pinned;

  it('is admin only, one at a time, and dropped when the message is deleted', async () => {
    const first = (await send('ani', 'info pertama')).body.message;
    const second = (await send('ani', 'info kedua')).body.message;
    expect((await call('POST', ['messages', String(first.id), 'pin'], 'ani')).status).toBe(403);
    await call('POST', ['messages', String(first.id), 'pin'], 'admin');
    await call('POST', ['messages', String(second.id), 'pin'], 'admin');
    expect((await pinned())?.id).toBe(second.id);
    // Unpinning a message that is no longer the pin changes nothing.
    await call('DELETE', ['messages', String(first.id), 'pin'], 'admin');
    expect((await pinned())?.id).toBe(second.id);
    await call('DELETE', ['messages', String(second.id)], 'admin');
    expect(await pinned()).toBeNull();
    expect((await call('POST', ['messages', String(second.id), 'pin'], 'admin')).status).toBe(400);
  });
});

describe('unread boundary and rejection reason', () => {
  it('points at the first unread message, and marking the newest id clears replies too', async () => {
    const root = (await send('ani', 'sampai sini')).body.message;
    await call('POST', ['read'], 'budi', { lastReadId: root.id });
    expect((await call('GET', ['messages'], 'budi')).body.firstUnreadId).toBeNull();
    const next = (await send('ani', 'belum dibaca')).body.message;
    const reply = (await call('POST', ['messages'], 'ani', { body: 'balasan', clientId: 'reply-unread-1', threadRootId: root.id })).body.message;
    const page = (await call('GET', ['messages'], 'budi')).body;
    expect(page.firstUnreadId).toBe(next.id);
    expect(page.latestId).toBe(reply.id);
    await call('POST', ['read'], 'budi', { lastReadId: page.latestId });
    expect((await call('GET', [], 'budi')).body.unreadCount).toBe(0);
  });

  it('shows the reason to the rejected user only until the next request', async () => {
    const user = await upsertUserByGoogleSub({ googleSub: 'cici', email: 'cici@example.com', name: 'cici' });
    ids.cici = user.id;
    tokens.cici = (await signSession('test-secret', user.id, ['mentee'])).token;
    await saveJoinRequest(user.id, 'Ingin ikut diskusi saja.', null);
    expect((await member('reject', 'cici', { reason: 'x'.repeat(301) })).status).toBe(400);
    await member('reject', 'cici', { reason: 'Mohon jelaskan background kamu.' });
    expect((await call('GET', [], 'cici')).body.rejectionReason).toBe('Mohon jelaskan background kamu.');
    await getClient().execute({ sql: 'UPDATE community_members SET decided_at = ? WHERE user_id = ?', args: [new Date(0).toISOString(), user.id] });
    const again = await call('POST', ['join'], 'cici', { answer: 'Junior QA, mau diskusi.', acceptGuidelines: true });
    expect(again.body.rejectionReason).toBeNull();
  });
});

describe('reactions', () => {
  const react = (who: string, id: number, emoji = '👍', on = true) =>
    call('POST', ['messages', String(id), 'reaction'], who, { emoji, on });
  const find = async (who: string, id: number) =>
    (await call('GET', ['messages'], who)).body.messages.find((m) => m.id === id)!;

  it('toggles once per member, tells each viewer which are theirs, and syncs through rev', async () => {
    const message = (await send('ani', 'beri reaksi')).body.message;
    const since = (await call('GET', ['messages'], 'ani')).body.rev;
    await react('budi', message.id);
    await react('budi', message.id);
    await react('ani', message.id);
    await react('ani', message.id, '🎉');

    const changed = await call('GET', ['messages'], 'ani', undefined, undefined, { after: String(since) });
    expect(changed.body.messages.map((m) => m.id)).toContain(message.id);
    expect((await find('budi', message.id)).reactions).toEqual([
      { emoji: '👍', count: 2, mine: true, names: ['budi', 'ani'] },
      { emoji: '🎉', count: 1, mine: false, names: ['ani'] },
    ]);
    await react('budi', message.id, '👍', false);
    expect((await find('budi', message.id)).reactions[0]).toMatchObject({ count: 1, mine: false });
  });

  it('refuses unknown emoji, muted members and deleted messages', async () => {
    const message = (await send('ani', 'terbatas')).body.message;
    expect((await react('budi', message.id, '💩')).status).toBe(400);
    await member('mute', 'budi', { hours: 1 });
    expect((await react('budi', message.id)).status).toBe(403);
    await member('unmute', 'budi');
    await react('budi', message.id);
    await call('DELETE', ['messages', String(message.id)], 'ani');
    expect((await react('budi', message.id)).status).toBe(404);
    expect((await find('ani', message.id)).reactions).toEqual([]);
  });
});

describe('review fixes', () => {
  it('closes the report when the admin deletes the message from the chat', async () => {
    const message = (await send('ani', 'dihapus dari chat')).body.message;
    await report('budi', message.id);
    await call('DELETE', ['messages', String(message.id)], 'admin');
    expect((await call('GET', ['reports'], 'admin')).body.reports.map((r) => r.messageId)).not.toContain(message.id);
  });

  it('keeps a mute through leave, request and cancel', async () => {
    await member('mute', 'budi', { hours: 168 });
    await call('POST', ['leave'], 'budi');
    await call('POST', ['join'], 'budi', { answer: 'Junior QA, mau diskusi.', acceptGuidelines: true });
    await call('DELETE', ['join'], 'budi');
    await call('POST', ['join'], 'budi', { answer: 'Junior QA, mau diskusi.', acceptGuidelines: true });
    await member('approve', 'budi');
    expect((await call('GET', [], 'budi')).body.mutedUntil).not.toBeNull();
    await member('unmute', 'budi');
  });
});

describe('ban', () => {
  it('can hide everything the user sent', async () => {
    const one = (await send('budi', 'satu')).body.message;
    await send('budi', 'dua');
    await report('ani', one.id);
    await member('ban', 'budi', { deleteMessages: true });
    expect((await call('GET', ['reports'], 'admin')).body.reports.map((r) => r.messageId)).not.toContain(one.id);
    const mine = (await call('GET', ['messages'], 'ani')).body.messages.filter((m) => m.author.id === ids.budi);
    expect(mine.length).toBe(2);
    expect(mine.every((m) => m.deletedBy === 'admin' && m.body === '')).toBe(true);
  });
});

describe('editing', () => {
  const patch = (who: string, id: number, body: string) => call('PATCH', ['messages', String(id)], who, { body });

  it('changes own messages only, and keeps what was reported', async () => {
    const sent = (await send('ani', 'teks kasar')).body.message;
    expect((await patch('budi', sent.id, 'bukan punyaku')).status).toBe(403);
    expect((await patch('admin', sent.id, 'ubah punya orang')).status).toBe(403);
    expect((await patch('ani', sent.id, '   ')).status).toBe(400);
    // Earlier cases removed budi, so the admin files this report.
    expect((await report('admin', sent.id)).status).toBe(200);

    const edited = (await patch('ani', sent.id, 'teks sopan')).body.message;
    expect(edited.body).toBe('teks sopan');
    expect(edited.editedAt).not.toBeNull();
    expect(edited.rev).toBeGreaterThan(sent.rev);
    const reports = (await call('GET', ['reports'], 'admin')).body.reports;
    expect(reports.find((r) => r.messageId === sent.id)).toMatchObject({ body: 'teks kasar', editedSinceReport: true });
  });

  it('stops after 24 hours, while muted, and once deleted', async () => {
    const sent = (await send('ani', 'awal')).body.message;
    await getClient().execute({ sql: 'UPDATE community_messages SET created_at = ? WHERE id = ?', args: [new Date(Date.now() - 25 * 3_600_000).toISOString(), sent.id] });
    expect((await patch('ani', sent.id, 'telat')).status).toBe(403);

    const fresh = (await send('ani', 'segar')).body.message;
    await member('mute', 'ani', { hours: 1 });
    expect((await patch('ani', fresh.id, 'saat mute')).status).toBe(403);
    await member('unmute', 'ani');
    await call('DELETE', ['messages', String(fresh.id)], 'ani');
    expect((await patch('ani', fresh.id, 'hidup lagi')).status).toBe(404);
  });
});

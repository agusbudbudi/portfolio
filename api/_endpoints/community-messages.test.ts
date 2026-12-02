// Message API against a throwaway SQLite file.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from './community';
import { signSession } from '../_lib/auth';
import { getClient } from '../_lib/turso';
import { upsertUserByGoogleSub } from '../_lib/userStore';
import { applyMemberAction, saveJoinRequest, writeVisibility } from '../_lib/communityStore';
import type { CommunityMessage } from '../../src/types/community';

const dir = mkdtempSync(join(tmpdir(), 'community-msg-'));
const tokens: Record<string, string> = {};
const ids: Record<string, string> = {};

interface Body {
  message: CommunityMessage;
  messages: CommunityMessage[];
  replies: CommunityMessage[];
  root: CommunityMessage;
  rev: number;
  hasMore: boolean;
  reset: boolean;
  unreadCount: number;
}

async function call(method: string, path: string[], who: string, body?: unknown, query: Record<string, string> = {}) {
  const out = { status: 0, body: {} as Body };
  const res = {
    setHeader: () => res,
    status: (code: number) => { out.status = code; return res; },
    json: (data: Body) => { out.body = data; return res; },
  };
  const headers = { authorization: `Bearer ${tokens[who]}` };
  await handler({ method, query: { ...query, path }, headers, body } as unknown as VercelRequest, res as unknown as VercelResponse);
  return out;
}

let n = 0;
const send = (who: string, body: string, extra: Record<string, unknown> = {}) =>
  call('POST', ['messages'], who, { body, clientId: `client-${++n}-xxxx`, ...extra });
const timeline = (who: string, query?: Record<string, string>) => call('GET', ['messages'], who, undefined, query);

beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db')}`;
  process.env.TURSO_AUTH_TOKEN = 'unused';
  process.env.SESSION_SECRET = 'test-secret';
  for (const who of ['admin', 'ani', 'budi', 'luar']) {
    const user = await upsertUserByGoogleSub({ googleSub: who, email: `${who}@example.com`, name: who });
    ids[who] = user.id;
    const roles = who === 'admin' ? ['admin'] : ['mentee'];
    await getClient().execute({ sql: 'UPDATE users SET roles = ? WHERE id = ?', args: [JSON.stringify(roles), user.id] });
    tokens[who] = (await signSession('test-secret', user.id, roles)).token;
  }
  await writeVisibility('public');
  for (const who of ['ani', 'budi']) {
    await saveJoinRequest(ids[who], 'Junior QA, mau diskusi.', null);
    await applyMemberAction(ids[who], 'approve', ids.admin);
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('community messages API', () => {
  it('refuses non-members on every message route', async () => {
    expect((await timeline('luar')).status).toBe(403);
    expect((await send('luar', 'halo')).status).toBe(403);
    expect((await call('GET', ['messages', '1', 'thread'], 'luar')).status).toBe(403);
    expect((await call('DELETE', ['messages', '1'], 'luar')).status).toBe(403);
  });

  it('validates the message', async () => {
    expect((await send('ani', '   ')).status).toBe(400);
    expect((await send('ani', 'x'.repeat(2001))).status).toBe(400);
    expect((await call('POST', ['messages'], 'ani', { body: 'halo', clientId: 'no' })).status).toBe(400);
  });

  it('sends, and never exposes email or other people\'s clientId', async () => {
    await send('ani', 'halo\nsemua');
    await send('admin', 'selamat datang');
    const { body } = await timeline('budi');
    expect(body.messages.map((m) => m.body)).toEqual(['halo\nsemua', 'selamat datang']);
    expect(body.messages[1].author.isAdmin).toBe(true);
    expect(body.messages.every((m) => m.clientId === null && !m.mine)).toBe(true);
    expect(JSON.stringify(body)).not.toContain('@example.com');
  });

  it('does not duplicate a retried send', async () => {
    const payload = { body: 'sekali saja', clientId: 'retry-me-123' };
    const first = await call('POST', ['messages'], 'ani', payload);
    const again = await call('POST', ['messages'], 'ani', payload);
    expect(again.body.message.id).toBe(first.body.message.id);
    expect((await timeline('ani')).body.messages.filter((m) => m.body === 'sekali saja')).toHaveLength(1);
  });

  it('keeps replies in the thread and syncs the count through rev', async () => {
    const root = (await send('ani', 'pertanyaan')).body.message;
    const since = (await timeline('budi')).body.rev;
    const reply = (await send('budi', 'jawaban', { threadRootId: root.id })).body.message;

    const changes = (await timeline('ani', { after: String(since) })).body;
    expect(changes.messages.map((m) => m.id).sort()).toEqual([root.id, reply.id].sort());
    expect(changes.messages.find((m) => m.id === root.id)?.replyCount).toBe(1);
    expect((await timeline('ani')).body.messages.some((m) => m.id === reply.id)).toBe(false);
    expect((await call('GET', ['messages', String(root.id), 'thread'], 'ani')).body.replies).toHaveLength(1);
    expect((await send('ani', 'bertingkat', { threadRootId: reply.id })).status).toBe(400);
  });

  it('unsends: body disappears for everyone and arrives as a change', async () => {
    const mine = (await send('ani', 'rahasia')).body.message;
    const since = (await timeline('budi')).body.rev;
    expect((await call('DELETE', ['messages', String(mine.id)], 'budi')).status).toBe(403);
    expect((await call('DELETE', ['messages', String(mine.id)], 'ani')).status).toBe(200);
    const changed = (await timeline('budi', { after: String(since) })).body.messages;
    expect(changed).toHaveLength(1);
    expect(changed[0]).toMatchObject({ id: mine.id, body: '', deletedBy: 'self' });
  });

  it('enforces the 24h unsend window, except for admins', async () => {
    const old = (await send('ani', 'lama')).body.message;
    await getClient().execute({
      sql: 'UPDATE community_messages SET created_at = ? WHERE id = ?',
      args: [new Date(Date.now() - 25 * 3_600_000).toISOString(), old.id],
    });
    expect((await call('DELETE', ['messages', String(old.id)], 'ani')).status).toBe(403);
    expect((await call('DELETE', ['messages', String(old.id)], 'admin')).body.message).toMatchObject({ deletedBy: 'admin' });
  });

  it('counts unread from others and clears it on read', async () => {
    const info = () => call('GET', [], 'budi');
    await call('POST', ['read'], 'budi', { lastReadId: 999_999 });
    expect((await info()).body.unreadCount).toBe(0);
    const sent = (await send('ani', 'baru')).body.message;
    expect((await info()).body.unreadCount).toBe(1);
    await call('POST', ['read'], 'budi', { lastReadId: sent.id });
    expect((await info()).body.unreadCount).toBe(0);
  });

  it('pages history and asks for a reload when too far behind', async () => {
    await getClient().execute({ sql: 'DELETE FROM rate_limits', args: [] });
    for (let i = 0; i < 205; i++) {
      if (i % 15 === 0) await getClient().execute({ sql: 'DELETE FROM rate_limits', args: [] });
      await send('budi', `pesan ${i}`);
    }
    const latest = (await timeline('ani')).body;
    expect(latest.messages).toHaveLength(50);
    expect(latest.hasMore).toBe(true);
    expect((await timeline('ani', { before: String(latest.messages[0].id) })).body.messages).toHaveLength(50);
    expect((await timeline('ani', { after: '0' })).body.reset).toBe(true);
  });

  it('limits sending to 20 a minute', async () => {
    await getClient().execute({ sql: 'DELETE FROM rate_limits', args: [] });
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) statuses.push((await send('ani', `cepat ${i}`)).status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(20);
    expect(statuses[20]).toBe(429);
  });

  it('cuts access as soon as a member is removed', async () => {
    await applyMemberAction(ids.budi, 'remove', ids.admin);
    expect((await timeline('budi')).status).toBe(403);
  });
});

// Preview route: who may trigger it and what gets stored. Fetching itself is
// covered in _lib/linkMetadata.test.ts.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from './community';
import { signSession } from '../_lib/auth';
import { upsertUserByGoogleSub } from '../_lib/userStore';
import { applyMemberAction, saveJoinRequest, writeVisibility } from '../_lib/communityStore';
import { fetchPageMetadata } from '../_lib/linkMetadata';
import type { CommunityMessage } from '../../src/types/community';

vi.mock('../_lib/linkMetadata.js', () => ({ fetchPageMetadata: vi.fn() }));
const fetcher = vi.mocked(fetchPageMetadata);

const dir = mkdtempSync(join(tmpdir(), 'community-preview-'));
const tokens: Record<string, string> = {};

async function call(method: string, path: string[], who: string, body?: unknown) {
  const out = { status: 0, body: {} as { message: CommunityMessage } };
  const res = {
    setHeader: () => res,
    status: (code: number) => { out.status = code; return res; },
    json: (data: { message: CommunityMessage }) => { out.body = data; return res; },
  };
  const headers = { authorization: `Bearer ${tokens[who]}` };
  await handler({ method, query: { path }, headers, body } as unknown as VercelRequest, res as unknown as VercelResponse);
  return out;
}

let n = 0;
const send = async (who: string, body: string) =>
  (await call('POST', ['messages'], who, { body, clientId: `preview-${++n}-xxxx` })).body.message;
const preview = (who: string, id: number) => call('POST', ['messages', String(id), 'preview'], who);

beforeAll(async () => {
  process.env.TURSO_DATABASE_URL = `file:${join(dir, 'test.db')}`;
  process.env.TURSO_AUTH_TOKEN = 'unused';
  process.env.SESSION_SECRET = 'test-secret';
  await writeVisibility('public');
  for (const who of ['ani', 'budi']) {
    const user = await upsertUserByGoogleSub({ googleSub: who, email: `${who}@example.com`, name: who });
    tokens[who] = (await signSession('test-secret', user.id, ['mentee'])).token;
    await saveJoinRequest(user.id, 'Junior QA, mau diskusi.', null);
    await applyMemberAction(user.id, 'approve', 'admin');
  }
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('community link preview', () => {
  it('stores the first link once, https thumbnail only', async () => {
    fetcher.mockResolvedValue({ title: 'Judul', thumbnail: 'http://example.com/a.png', source: 'example.com' });
    const message = await send('ani', 'cek https://example.com/a dan https://example.com/b');
    expect((await preview('ani', message.id)).body.message.linkPreview).toEqual({
      url: 'https://example.com/a', title: 'Judul', description: null, thumbnail: null, source: 'example.com',
    });
    await preview('ani', message.id);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('only the author can trigger it', async () => {
    const message = await send('ani', 'https://example.com/c');
    expect((await preview('budi', message.id)).status).toBe(403);
  });

  it('keeps the message when fetching fails, and skips messages without a link', async () => {
    fetcher.mockReset().mockRejectedValue(new Error('boom'));
    const bad = await send('ani', 'https://example.com/d');
    expect((await preview('ani', bad.id)).body.message).toMatchObject({ body: 'https://example.com/d', linkPreview: null });
    const plain = await send('ani', 'tanpa link');
    await preview('ani', plain.id);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('drops the preview with the message', async () => {
    fetcher.mockReset().mockResolvedValue({ title: 'Judul', source: 'example.com' });
    const message = await send('ani', 'https://example.com/e');
    await preview('ani', message.id);
    const deleted = await call('DELETE', ['messages', String(message.id)], 'ani');
    expect(deleted.body.message).toMatchObject({ linkPreview: null, deletedBy: 'self' });
  });
});

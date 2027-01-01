// Kit access end to end through the real handler, store and schema on a
// throwaway SQLite file. Blob is mocked (a small real PDF is stored).
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from 'pdf-lib';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'kits-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.BLOB_PRIVATE_READ_WRITE_TOKEN = 'blob-test';
delete process.env.RESEND_API_KEY;

const blobStore = new Map<string, Buffer>();
vi.mock('@vercel/blob', () => ({
  BlobError: class BlobError extends Error {},
  put: vi.fn(async (key: string, body: Buffer, opts: { access: string }) => {
    if (opts.access !== 'private') throw new Error('kit files must be private');
    const url = `https://store.private.blob.vercel-storage.com/${key}`;
    blobStore.set(url, body);
    return { url, downloadUrl: url, pathname: key };
  }),
  get: vi.fn(async (url: string) => {
    const body = blobStore.get(url);
    if (!body) return null;
    return { statusCode: 200, stream: new Blob([body]).stream(), headers: new Headers(), blob: {} };
  }),
}));

const { default: kits } = await import('./kits');
const { getClient, migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { ensureProductsSeeded } = await import('../_lib/productStore');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any; sent?: unknown; headers: Record<string, string> }
type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

async function call(handler: Handler, method: string, route: string, opts: { token?: string; body?: unknown; query?: Record<string, string>; headers?: Record<string, string> } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean), ...(opts.query ?? {}) },
    headers: { ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}), ...(opts.headers ?? {}) },
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined, headers: {} };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    send(body: unknown) { out.sent = body; return res; },
    setHeader(k: string, v: string) { out.headers[k.toLowerCase()] = v; return res; },
    end() { return res; },
  } as unknown as VercelResponse;
  await handler(req, res);
  return out;
}

const now = new Date().toISOString();
let buyer = '';
let other = '';
let admin = '';
let kitId = '';
let pdfPath = '';

const COVER_URL = 'https://abc.public.blob.vercel-storage.com/Products/cheat-cover.webp';
const kitBody = (status: 'draft' | 'active', filePath: string) => ({
  slug: 'kit-interview', title: 'QA Interview Kit', description: 'Isi kit', status,
  sections: [
    { id: 'secqa0001', kind: 'qa', title: 'Pertanyaan', items: [{ id: 'q00000001', question: 'Apa itu regression test?', answer: 'Jawaban **lengkap**.', level: 'junior' }] },
    { id: 'secfile01', kind: 'files', title: 'Materi', items: [{ id: 'f00000001', label: 'Cheat sheet', path: filePath, size: 1000, coverUrl: COVER_URL }] },
    { id: 'secwork01', kind: 'worked_project', title: 'SplitBill dikerjakan', projectId: 'splitbill' },
  ],
});

beforeAll(async () => {
  await migrate();
  await ensureProductsSeeded();
  const db = getClient();
  for (const [id, roles] of [['u-buyer', ['mentee']], ['u-other', ['mentee']], ['u-admin', ['admin']]] as const) {
    await db.execute({
      sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [id, `sub-${id}`, `${id}@example.com`, `Nama ${id}`, JSON.stringify(roles), now, now],
    });
  }
  buyer = (await signSession('test-secret', 'u-buyer', ['mentee'])).token;
  other = (await signSession('test-secret', 'u-other', ['mentee'])).token;
  admin = (await signSession('test-secret', 'u-admin', ['admin'])).token;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('admin', () => {
  it('creates a draft kit, uploads a private PDF, saves with a version check', async () => {
    expect((await call(kits, 'POST', 'admin', { token: buyer, body: kitBody('draft', '') })).status).toBe(401);
    expect((await call(kits, 'POST', 'admin', { token: admin, body: { ...kitBody('draft', ''), slug: 'admin' } })).status).toBe(400);

    const created = await call(kits, 'POST', 'admin', { token: admin, body: { ...kitBody('draft', ''), sections: [] } });
    expect(created.status).toBe(201);
    kitId = created.json.id;

    const notPdf = await call(kits, 'POST', `admin/${kitId}/files`, { token: admin, body: { dataBase64: Buffer.from('hello').toString('base64') } });
    expect(notPdf.status).toBe(400);
    const doc = await PDFDocument.create();
    doc.addPage([400, 600]);
    const upload = await call(kits, 'POST', `admin/${kitId}/files`, { token: admin, body: { dataBase64: Buffer.from(await doc.save()).toString('base64') } });
    expect(upload.status).toBe(200);
    pdfPath = upload.json.path;

    const saved = await call(kits, 'PUT', `admin/${kitId}`, { token: admin, body: kitBody('draft', pdfPath), headers: { 'x-kit-updated-at': created.json.updatedAt } });
    expect(saved.status).toBe(200);
    const stale = await call(kits, 'PUT', `admin/${kitId}`, { token: admin, body: kitBody('active', pdfPath), headers: { 'x-kit-updated-at': created.json.updatedAt } });
    expect(stale.json.error).toBe('conflict');
    const active = await call(kits, 'PUT', `admin/${kitId}`, { token: admin, body: kitBody('active', pdfPath), headers: { 'x-kit-updated-at': saved.json.updatedAt } });
    expect(active.json.status).toBe('active');

    // The interview kit product opens this kit; its delivery date is in the past.
    await getClient().execute({ sql: "UPDATE products SET kit_id = ?, status = 'active', delivery_date = '2026-01-01' WHERE id = 'interview-kit'", args: [kitId] });
    const list = await call(kits, 'GET', 'admin', { token: admin });
    expect(list.json.kits[0].products.map((p: { id: string }) => p.id)).toEqual(['interview-kit']);
  });
});

describe('buyer access', () => {
  it('refuses guests and people who did not buy, and never caches', async () => {
    const guest = await call(kits, 'GET', 'kit-interview');
    expect(guest.status).toBe(401);
    expect(guest.headers['cache-control']).toContain('no-store');
    const notOwner = await call(kits, 'GET', 'kit-interview', { token: other });
    expect(notOwner.status).toBe(403);
    expect(notOwner.json).toMatchObject({ error: 'not_owned', productSlug: 'interview-kit' });
    expect((await call(kits, 'GET', 'kit-interview/sections/secqa0001', { token: other })).status).toBe(403);
  });

  it('opens for the buyer, one section at a time, files without their storage path', async () => {
    await getClient().execute({
      sql: `INSERT INTO entitlements (id, user_id, kind, order_id, granted_at) VALUES ('ent_test1', 'u-buyer', 'product:interview-kit', 'ord_testorder00001', ?)`,
      args: [now],
    });
    const outline = await call(kits, 'GET', 'kit-interview', { token: buyer });
    expect(outline.status).toBe(200);
    expect(outline.json.licensee).toMatchObject({ email: 'u-buyer@example.com', orderCode: 'MQA-TESTOR' });
    expect(outline.json.sections.map((s: { kind: string }) => s.kind)).toEqual(['qa', 'files', 'worked_project']);
    expect(JSON.stringify(outline.json)).not.toContain('regression');

    const files = await call(kits, 'GET', 'kit-interview/sections/secfile01', { token: buyer });
    expect(JSON.stringify(files.json)).not.toContain('private.blob.vercel-storage.com'); // never the PDF's storage path
    expect(files.json.items[0].coverUrl).toBe(COVER_URL); // the public cover is meant to be seen
    const worked = await call(kits, 'GET', 'kit-interview/sections/secwork01', { token: buyer });
    const firstKey = worked.json.project.phases[0].assignments.find((a: { answerKey: unknown }) => a.answerKey)?.answerKey;
    expect(firstKey.items.length).toBeGreaterThan(3); // the full key, not the free part

    const mine = await call(kits, 'GET', 'mine', { token: buyer });
    expect(mine.json.kits).toEqual([expect.objectContaining({ slug: 'kit-interview', availableFrom: null })]);
  });

  it('stamps the PDF for the buyer; the link works for 5 minutes and only while they own it', async () => {
    const link = await call(kits, 'POST', 'kit-interview/files/f00000001/link', { token: buyer });
    const t = new URL(link.json.url, 'https://x').searchParams.get('t')!;
    const file = await call(kits, 'GET', 'file', { query: { t } });
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('application/pdf');
    const stamped = await PDFDocument.load(file.sent as Buffer);
    expect(stamped.getSubject()).toContain('u-buyer@example.com');

    expect((await call(kits, 'GET', 'file', { query: { t: `${t}x` } })).status).toBe(403);
    expect((await call(kits, 'POST', 'kit-interview/files/f00000001/link', { token: other })).status).toBe(403);

    // Refund: the entitlement is revoked, the same link and the kit stop working.
    await getClient().execute("UPDATE entitlements SET revoked_at = '2026-12-31T00:00:00.000Z' WHERE id = 'ent_test1'");
    expect((await call(kits, 'GET', 'file', { query: { t } })).status).toBe(403);
    expect((await call(kits, 'GET', 'kit-interview', { token: buyer })).status).toBe(403);
  });

  it('keeps a pre-order kit closed until its delivery date, logs reads for admin', async () => {
    await getClient().execute("UPDATE entitlements SET revoked_at = NULL WHERE id = 'ent_test1'");
    await getClient().execute("UPDATE products SET delivery_date = '2999-01-01' WHERE id = 'interview-kit'");
    const early = await call(kits, 'GET', 'kit-interview', { token: buyer });
    expect(early.json).toMatchObject({ error: 'not_yet', availableFrom: '2999-01-01' });
    expect((await call(kits, 'GET', 'kit-interview', { token: admin })).json.preview).toBe(true);
    const readers = await call(kits, 'GET', `admin/${kitId}/readers`, { token: admin });
    expect(readers.json.readers[0]).toMatchObject({ userId: 'u-buyer', downloads: 1 });
    expect((await call(kits, 'DELETE', `admin/${kitId}`, { token: admin })).json.error).toBe('in_use');
  });
});

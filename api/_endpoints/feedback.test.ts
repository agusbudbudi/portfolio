// Public "Kata peserta" summary through the real handler, store and schema on a
// throwaway SQLite file: admin sets a public statement, learners answer, the
// public endpoint returns only what may be shown.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'feedback-summary-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';

const { default: handler } = await import('./feedback');
const { getClient, migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any; headers: Record<string, string> }

async function call(method: string, route: string, opts: { token?: string; body?: unknown; query?: Record<string, string> } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean), ...(opts.query ?? {}) },
    headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined, headers: {} };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    end() { return res; },
    setHeader(k: string, v: string) { out.headers[k.toLowerCase()] = v; return res; },
  } as unknown as VercelResponse;
  await handler(req, res);
  return out;
}

const now = new Date().toISOString();
let admin = '';
const learners: string[] = [];
let scaleId = '';
let textId = '';

const options = [
  { id: 'belum', label: 'Belum yakin' },
  { id: 'mulai', label: 'Mulai paham' },
  { id: 'yakin', label: 'Yakin' },
];

beforeAll(async () => {
  await migrate();
  const db = getClient();
  await db.execute({
    sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: ['u-admin', 'sub-admin', 'admin@example.com', 'Admin', '["admin"]', now, now],
  });
  admin = (await signSession('test-secret', 'u-admin', ['admin'])).token;
  for (let i = 0; i < 6; i++) {
    const id = `u-${i}`;
    await db.execute({
      sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [id, `sub-${id}`, `${id}@example.com`, `Peserta ${i}`, '["mentee"]', now, now],
    });
    learners.push((await signSession('test-secret', id, ['mentee'])).token);
  }

  const scale = await call('POST', 'questions', {
    token: admin,
    body: { type: 'scale', prompt: 'Seberapa yakin kamu?', publicLabel: 'Keyakinan menerapkan materi', config: { options }, status: 'active' },
  });
  scaleId = scale.json.id;
  expect(scale.json.publicLabel).toBe('Keyakinan menerapkan materi');
  const text = await call('POST', 'questions', {
    token: admin,
    body: { type: 'text', prompt: 'Apa yang kurang?', publicLabel: 'dibuang', config: { maxLength: 200 }, status: 'active' },
  });
  textId = text.json.id;
  expect(text.json.publicLabel).toBeUndefined();
  const flow = await call('POST', 'flows', {
    token: admin,
    body: { name: 'Akhir modul', title: 'Gimana modul ini?', status: 'active', askConsent: false, items: [{ questionId: scaleId, required: true }, { questionId: textId, required: false }] },
  });

  const modules = [{ id: 'm1', title: 'Modul 1', items: [{ id: 'cp1', kind: 'feedback', flowId: flow.json.id }] }];
  await db.execute({
    sql: `INSERT INTO qa_courses (id, slug, title, description, level, estimated_hours, status, modules, created_at, updated_at)
          VALUES ('c1', 'junior', 'Junior QA', 'desc', 'beginner', 4, 'published', ?, ?, ?),
                 ('c2', 'draft', 'Draft', 'desc', 'beginner', 4, 'draft', '[]', ?, ?)`,
    args: [JSON.stringify(modules), now, now, now, now],
  });
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const answer = (token: string, value: string, status: 'submitted' | 'skipped' = 'submitted') =>
  call('POST', 'responses', {
    token,
    body: { contextType: 'course', contextId: 'junior', checkpointId: 'cp1', status, answers: status === 'submitted' ? { [scaleId]: value, [textId]: 'rahasia' } : {} },
  });

describe('GET /api/feedback/summary', () => {
  it('is empty before anyone answers', async () => {
    const res = await call('GET', 'summary', { query: { course: 'junior' } });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ respondents: 0, items: [] });
    expect(res.headers['cache-control']).toContain('s-maxage');
    for (let i = 0; i < 4; i++) expect((await answer(learners[i], 'yakin')).status).toBe(200);
  });

  it('shows the statement card with picked options only, no text answers or names', async () => {
    await answer(learners[4], 'mulai');
    await answer(learners[5], 'mulai', 'skipped');
    const res = await call('GET', 'summary', { query: { course: 'junior' } });
    expect(res.json.respondents).toBe(5);
    expect(res.json.items).toEqual([{
      questionId: scaleId,
      type: 'scale',
      statement: 'Keyakinan menerapkan materi',
      total: 5,
      options: [
        { label: 'Mulai paham', count: 1, percent: 20, top: false },
        { label: 'Yakin', count: 4, percent: 80, top: true },
      ],
    }]);
    expect(JSON.stringify(res.json)).not.toMatch(/rahasia|Peserta/);
  });

  it('hides a question once its statement is cleared', async () => {
    const q = await call('PUT', `questions/${scaleId}`, {
      token: admin,
      body: { type: 'scale', prompt: 'Seberapa yakin kamu?', config: { options }, status: 'active' },
    });
    expect(q.status).toBe(200);
    expect((await call('GET', 'summary', { query: { course: 'junior' } })).json.items).toEqual([]);
  });

  it('404s for a draft or unknown course and needs the course query', async () => {
    expect((await call('GET', 'summary', { query: { course: 'draft' } })).status).toBe(404);
    expect((await call('GET', 'summary', { query: { course: 'nope' } })).status).toBe(404);
    expect((await call('GET', 'summary')).status).toBe(400);
  });
});

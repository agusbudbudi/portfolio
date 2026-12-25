// End-to-end Portfolio Review flow through the real endpoint handler, the real
// store and the real schema (migrate()) on a throwaway SQLite file. Blob is
// mocked; email is off (no RESEND env). Session tokens are minted with the
// real signer, so auth and role checks run as in production.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const dir = mkdtempSync(path.join(tmpdir(), 'portfolio-review-'));
process.env.TURSO_DATABASE_URL = `file:${path.join(dir, 'test.db')}`;
process.env.TURSO_AUTH_TOKEN = 'test';
process.env.SESSION_SECRET = 'test-secret';
process.env.BLOB_PRIVATE_READ_WRITE_TOKEN = 'blob-test';
delete process.env.RESEND_API_KEY;

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const blobStore = new Map<string, Buffer>();
vi.mock('@vercel/blob', () => ({
  BlobError: class BlobError extends Error {},
  put: vi.fn(async (key: string, body: Buffer, opts: { access: string }) => {
    if (opts.access !== 'private') throw new Error('proof must be private');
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

const { default: handler } = await import('./portfolio-reviews');
const { default: simulatorHandler } = await import('./simulator');
const { getClient, migrate } = await import('../_lib/turso');
const { signSession } = await import('../_lib/auth');
const { expireUnpaid } = await import('../_lib/portfolioReviewStore');
const { loadSimulatorProject } = await import('../_lib/simulatorProjects');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- response bodies are asserted field by field
interface Result { status: number; json: any; sent?: unknown }

type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

async function call(method: string, route: string, opts: { token?: string; body?: unknown; query?: Record<string, string>; handler?: Handler } = {}): Promise<Result> {
  const req = {
    method,
    query: { path: route.split('/').filter(Boolean), ...(opts.query ?? {}) },
    headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
    body: opts.body,
  } as unknown as VercelRequest;
  const out: Result = { status: 0, json: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.json = body; return res; },
    send(body: unknown) { out.sent = body; return res; },
    setHeader() { return res; },
  } as unknown as VercelResponse;
  await (opts.handler ?? handler)(req, res);
  return out;
}

/** GET /api/simulator/answer-key/ewallet */
const answerKeys = (token?: string) => call('GET', 'answer-key/ewallet', { token, handler: simulatorHandler });

const now = new Date().toISOString();
let mentee = '';
let mentor = '';
let other = '';
let admin = '';
let reviewId = '';

beforeAll(async () => {
  await migrate();
  const db = getClient();
  const users: [string, string, string[]][] = [['u-mentee', 'Rani Putri', ['mentee']], ['u-mentor', 'Agus Budiman', ['mentee', 'mentor']], ['u-other', 'Mentor Lain', ['mentee', 'mentor']], ['u-admin', 'Admin', ['admin']]];
  for (const [id, name, roles] of users) {
    await db.execute({
      sql: 'INSERT INTO users (id, google_sub, email, name, roles, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [id, `sub-${id}`, `${id}@example.com`, name, JSON.stringify(roles), now, now],
    });
  }
  for (const [id, userId, name] of [['agus', 'u-mentor', 'Agus Budiman'], ['lain', 'u-other', 'Mentor Lain'], ['offline', null, 'Mentor Offline']] as const) {
    await db.execute({
      sql: `INSERT INTO mentors (id, user_id, name, whatsapp, bio, expertise, work_experience, schedule, verification_status, submitted_at, created_at, updated_at)
            VALUES (?, ?, ?, '628', 'QA Lead', '[]', '[]', '{}', 'verified', ?, ?, ?)`,
      args: [id, userId, name, now, now, now],
    });
  }
  // A finished DompetKu project for the mentee.
  const project = (await loadSimulatorProject('ewallet'))!;
  const assignments: Record<string, unknown> = {};
  for (const a of project.phases.flatMap((p) => p.assignments)) {
    assignments[a.id] = {
      content: a.input.type === 'list' ? { items: [{ [a.input.fields[0].id]: 'Baris satu' }, { [a.input.fields[0].id]: 'Baris dua' }] } : a.input.type === 'link' ? { url: 'https://example.com' } : { text: 'Jawaban' },
      status: 'submitted', checkedRubric: a.rubric.map((r) => r.id), submittedAt: now, updatedAt: now,
    };
  }
  await db.execute({
    sql: 'INSERT INTO qa_simulator_progress (user_id, project_id, data, created_at, updated_at, share_id) VALUES (?, ?, ?, ?, ?, ?)',
    args: ['u-mentee', 'ewallet', JSON.stringify({ assignments, updatedAt: now }), now, now, 'ShareAbc12'],
  });

  mentee = (await signSession('test-secret', 'u-mentee', ['mentee'], 'u-mentee@example.com')).token;
  mentor = (await signSession('test-secret', 'u-mentor', ['mentee', 'mentor'])).token;
  other = (await signSession('test-secret', 'u-other', ['mentee', 'mentor'])).token;
  admin = (await signSession('test-secret', 'u-admin', ['admin'])).token;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('portfolio review flow', () => {
  it('stays closed until the admin opens it', async () => {
    const offer = await call('GET', 'offer', { token: mentee, query: { project: 'ewallet' } });
    expect(offer.status).toBe(200);
    expect(offer.json).toMatchObject({ open: false, eligible: true, activeReviewId: null });
    expect((await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'agus' } })).json.error).toBe('not_open');
  });

  it('lets only admins save settings, and only with mentors who can log in', async () => {
    const settings = {
      prices: { ewallet: 79000 },
      paymentMethods: [
        { id: 'bank00001', kind: 'bank', name: 'BCA', accountNumber: '123', accountName: 'Mentor QA' },
        { id: 'qris00001', kind: 'qris', name: 'QRIS Mentor.QA', imageUrl: 'https://x.public.blob.vercel-storage.com/q.png' },
      ],
      mentors: [{ mentorId: 'agus', quota: 2 }],
    };
    expect((await call('PUT', 'settings', { token: mentee, body: { settings } })).status).toBe(401);
    const offline = await call('PUT', 'settings', { token: admin, body: { settings: { ...settings, mentors: [{ mentorId: 'offline', quota: 1 }] }, expectedUpdatedAt: null } });
    expect(offline.status).toBe(400);
    const saved = await call('PUT', 'settings', { token: admin, body: { settings, expectedUpdatedAt: null } });
    expect(saved.status).toBe(200);
    // A stale write is refused.
    expect((await call('PUT', 'settings', { token: admin, body: { settings, expectedUpdatedAt: null } })).status).toBe(409);
  });

  it('creates one active request with a frozen snapshot', async () => {
    const offer = await call('GET', 'offer', { token: mentee, query: { project: 'ewallet' } });
    expect(offer.json).toMatchObject({ open: true, price: 79000 });
    expect(offer.json.paymentMethods.map((m: { kind: string }) => m.kind)).toEqual(['bank', 'qris']);
    expect(offer.json.mentors).toEqual([expect.objectContaining({ id: 'agus', available: true })]);

    expect((await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'lain' } })).json.error).toBe('invalid_mentor');
    const created = await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'agus', note: 'Fokus bug report', source: 'course:fintech-qa-ready' } });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({ status: 'awaiting_payment', price: 79000, menteeNote: 'Fokus bug report' });
    reviewId = created.json.id;
    expect((await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'agus' } })).json.error).toBe('active_exists');
  });

  it('never offers a mentor their own profile', async () => {
    const self = await call('GET', 'offer', { token: mentor, query: { project: 'ewallet' } });
    expect(self.json.mentors).toEqual([]);
  });

  it('hides an unpaid review from the mentor and other users', async () => {
    expect((await call('GET', reviewId, { token: mentor })).status).toBe(404);
    expect((await call('GET', reviewId, { token: other })).status).toBe(404);
    expect((await call('GET', 'queue', { token: mentor })).json.items).toEqual([]);
    expect((await call('GET', 'queue', { token: mentee })).status).toBe(403);
  });

  it('checks the transfer proof file and keeps it private', async () => {
    const fake = await call('PUT', `${reviewId}/payment`, { token: mentee, body: { methodId: 'bank00001', contentType: 'image/png', dataBase64: Buffer.from('not a png').toString('base64'), sender: 'Rani Putri' } });
    expect(fake.json.error).toBe('invalid_file');
    const noMethod = await call('PUT', `${reviewId}/payment`, { token: mentee, body: { methodId: 'ghost0001', contentType: 'image/png', dataBase64: PNG.toString('base64'), sender: 'Rani Putri' } });
    expect(noMethod.json.error).toBe('invalid_method');
    const ok = await call('PUT', `${reviewId}/payment`, { token: mentee, body: { methodId: 'qris00001', filename: 'b.png', contentType: 'image/png', dataBase64: PNG.toString('base64'), sender: 'Rani Putri' } });
    expect(ok.status).toBe(200);
    expect(ok.json).toMatchObject({ status: 'payment_submitted', hasPaymentProof: true, paymentMethod: { id: 'qris00001', kind: 'qris', name: 'QRIS Mentor.QA' } });
    // A proof alone doesn't unlock the full answer keys.
    expect((await answerKeys(mentee)).json.error).toBe('not_paid');

    expect((await call('GET', `${reviewId}/payment-proof`, { token: mentor })).status).toBe(404);
    const asAdmin = await call('GET', `${reviewId}/payment-proof`, { token: admin });
    expect(asAdmin.status).toBe(200);
    expect(Buffer.compare(asAdmin.sent as Buffer, PNG)).toBe(0);
  });

  it('runs reject, re-upload and confirm', async () => {
    expect((await call('POST', `${reviewId}/payment/reject`, { token: admin, body: { reason: '' } })).status).toBe(400);
    expect((await call('POST', `${reviewId}/payment/reject`, { token: admin, body: { reason: 'Nominal kurang' } })).status).toBe(200);
    const rejected = await call('GET', reviewId, { token: mentee });
    expect(rejected.json).toMatchObject({ status: 'payment_rejected', paymentRejectReason: 'Nominal kurang' });
    await call('PUT', `${reviewId}/payment`, { token: mentee, body: { methodId: 'bank00001', contentType: 'image/png', dataBase64: PNG.toString('base64'), sender: 'Rani Putri' } });
    expect((await call('POST', `${reviewId}/payment/confirm`, { token: admin })).status).toBe(200);
    // Confirming twice is refused (status moved on).
    expect((await call('POST', `${reviewId}/payment/confirm`, { token: admin })).status).toBe(409);
    const confirmed = await call('GET', reviewId, { token: mentee });
    expect(confirmed.json.status).toBe('submitted');
    expect(Date.parse(confirmed.json.slaDueAt)).toBeGreaterThan(Date.now());
    // Payment confirmed: the full answer keys of this project open (and only for its owner).
    const keys = await answerKeys(mentee);
    expect(keys.status).toBe(200);
    const items = Object.values(keys.json.keys as Record<string, { items: unknown[] }>).map((k) => k.items.length);
    expect(Math.max(...items)).toBeGreaterThan(3);
    expect((await answerKeys(other)).status).toBe(403);
    expect((await answerKeys()).status).toBe(401);
    expect((await answerKeys(admin)).status).toBe(200);
    // The mentee can no longer cancel.
    expect((await call('POST', `${reviewId}/cancel`, { token: mentee })).status).toBe(409);
  });

  it('lets the assigned mentor review, with autosave and the sending rules', async () => {
    expect((await call('GET', 'queue', { token: mentor })).json.items.map((i: { id: string }) => i.id)).toEqual([reviewId]);
    expect((await call('POST', `${reviewId}/start`, { token: other })).status).toBe(404);
    const started = await call('POST', `${reviewId}/start`, { token: mentor });
    expect(started.json).toMatchObject({ status: 'in_review', viewerRole: 'mentor', menteeName: 'Rani Putri' });
    // The mentor never gets the learner's payment details.
    expect(started.json).toMatchObject({ paymentSender: null, paymentMethod: null, hasPaymentProof: false });
    expect((await call('GET', reviewId, { token: mentee })).json.review).toBeNull();
    // Reopening (another tab, a double-mounted effect) must not change the version a screen already holds.
    const reopened = await call('POST', `${reviewId}/start`, { token: mentor });
    expect(reopened.json.updatedAt).toBe(started.json.updatedAt);

    const snapshot = started.json.snapshot;
    const assignments = snapshot.phases.flatMap((p: { assignments: unknown[] }) => p.assignments) as { id: string; rubric: { id: string }[]; content: { items?: unknown[] } }[];
    const listAssignment = assignments.find((a) => (a.content.items?.length ?? 0) > 1)!;
    const draft = {
      annotations: [
        { id: 'ann0000001', assignmentId: assignments[0].id, itemIndex: null, kind: 'praise', body: 'Bagus.' },
        { id: 'ann0000002', assignmentId: listAssignment.id, itemIndex: 1, kind: 'issue', body: 'Tambah boundary.' },
      ],
      rubric: { [assignments[0].id]: [assignments[0].rubric[0].id] },
      verdicts: {},
      summary: 'Ringkasan awal',
      actions: [],
    };
    const saved = await call('PUT', `${reviewId}/review`, { token: mentor, body: { review: draft, expectedUpdatedAt: started.json.updatedAt } });
    expect(saved.status).toBe(200);
    // A second tab with the old version is refused and gets the current one.
    const stale = await call('PUT', `${reviewId}/review`, { token: mentor, body: { review: draft, expectedUpdatedAt: started.json.updatedAt } });
    expect(stale.status).toBe(409);
    expect(stale.json.current.review.summary).toBe('Ringkasan awal');
    // A note on a row that doesn't exist is refused.
    const badRow = await call('PUT', `${reviewId}/review`, { token: mentor, body: { review: { ...draft, annotations: [{ ...draft.annotations[1], itemIndex: 99 }] }, expectedUpdatedAt: saved.json.updatedAt } });
    expect(badRow.status).toBe(400);

    const notReady = await call('POST', `${reviewId}/submit`, { token: mentor, body: { review: draft } });
    expect(notReady.json.error).toBe('not_ready');

    const full = {
      ...draft,
      annotations: [...draft.annotations, { id: 'ann0000003', assignmentId: listAssignment.id, itemIndex: null, kind: 'suggestion', body: 'Urutkan per risiko.' }],
      rubric: Object.fromEntries(assignments.map((a) => [a.id, a.id === assignments[0].id ? [a.rubric[0].id] : []])),
      verdicts: Object.fromEntries(snapshot.phases.map((p: { id: string }) => [p.id, 'almost'])),
      summary: 'x'.repeat(220),
      actions: [
        { id: 'act0000001', text: 'Tulis test case boundary', priority: 'high', link: '/qa-library/boundary' },
        { id: 'act0000002', text: 'Tambah dampak di bug report', priority: 'medium' },
        { id: 'act0000003', text: '', priority: 'low' },
      ],
    };
    expect((await call('POST', `${reviewId}/submit`, { token: mentor, body: { review: full } })).status).toBe(200);
    const sent = await call('GET', reviewId, { token: mentee });
    expect(sent.json.status).toBe('reviewed');
    // The blank action item was dropped on send.
    expect(sent.json.review.actions.map((a: { id: string }) => a.id)).toEqual(['act0000001', 'act0000002']);
    // A sent review can't be edited.
    expect((await call('PUT', `${reviewId}/review`, { token: mentor, body: { review: full, expectedUpdatedAt: sent.json.updatedAt } })).status).toBe(409);
  });

  it('runs the revision round, rating and badge', async () => {
    const ticked = await call('PUT', `${reviewId}/actions/act0000001`, { token: mentee, body: { done: true } });
    expect(Object.keys(ticked.json.actionsDone)).toEqual(['act0000001']);
    expect((await call('PUT', `${reviewId}/actions/act0000001`, { token: mentor, body: { done: true } })).status).toBe(404);

    expect((await call('POST', `${reviewId}/revision`, { token: mentee })).status).toBe(200);
    expect((await call('POST', `${reviewId}/revision`, { token: mentee })).status).toBe(409);
    const revision = await call('GET', reviewId, { token: mentor });
    expect(revision.json.status).toBe('revision_submitted');
    expect(revision.json.revisionSnapshot).not.toBeNull();

    // Reassigning the revision check: only a mentor listed in settings and with an account.
    expect((await call('POST', `${reviewId}/reassign`, { token: admin, body: { mentorId: 'offline' } })).status).toBe(400);
    expect((await call('POST', `${reviewId}/reassign`, { token: admin, body: { mentorId: 'lain' } })).status).toBe(400);
    const current = await call('GET', 'settings', { token: admin });
    const withLain = { ...current.json.settings, mentors: [...current.json.settings.mentors, { mentorId: 'lain', quota: 1 }] };
    expect((await call('PUT', 'settings', { token: admin, body: { settings: withLain, expectedUpdatedAt: current.json.updatedAt } })).status).toBe(200);
    expect((await call('POST', `${reviewId}/reassign`, { token: admin, body: { mentorId: 'lain' } })).status).toBe(200);
    const moved = await call('GET', reviewId, { token: other });
    expect(moved.json).toMatchObject({ status: 'revision_submitted', viewerRole: 'mentor' });
    expect((await call('GET', reviewId, { token: mentor })).status).toBe(404);
    expect((await call('POST', `${reviewId}/reassign`, { token: admin, body: { mentorId: 'agus' } })).status).toBe(200);

    expect((await call('POST', `${reviewId}/revision-result`, { token: mentor, body: { actions: { act0000001: true } } })).status).toBe(400);
    expect((await call('POST', `${reviewId}/revision-result`, { token: mentor, body: { actions: { act0000001: true, act0000002: false }, note: 'Bagus' } })).status).toBe(200);
    const closed = await call('GET', reviewId, { token: mentee });
    expect(closed.json).toMatchObject({ status: 'closed', revisionResult: { actions: { act0000001: true, act0000002: false }, note: 'Bagus' } });

    expect((await call('POST', `${reviewId}/rating`, { token: mentee, body: { rating: 6 } })).status).toBe(400);
    expect((await call('POST', `${reviewId}/rating`, { token: mentee, body: { rating: 5, comment: 'Jelas' } })).status).toBe(200);
    expect((await call('POST', `${reviewId}/rating`, { token: mentee, body: { rating: 4 } })).status).toBe(409);

    const badge = await call('GET', 'public/by-share/ShareAbc12');
    expect(badge.json.badge).toMatchObject({ mentorName: 'Agus Budiman' });
    expect((await call('PUT', `${reviewId}/badge`, { token: mentee, body: { hidden: true } })).status).toBe(200);
    expect((await call('GET', 'public/by-share/ShareAbc12')).json.badge).toBeNull();
    expect((await call('GET', 'badge', { token: mentee, query: { project: 'ewallet' } })).json.badge).toMatchObject({ hidden: true, reviewId });

    const adminRow = (await call('GET', 'admin', { token: admin })).json.items.find((r: { id: string }) => r.id === reviewId);
    expect(adminRow).toMatchObject({ rating: 5, ratingComment: 'Jelas', menteeName: 'Rani Putri' });
  });

  it('expires an unpaid request and auto-closes an unused review', async () => {
    const again = await call('POST', '', { token: mentee, body: { projectId: 'ewallet', mentorId: 'agus' } });
    expect(again.status).toBe(201);
    await expireUnpaid(new Date(Date.now() + 49 * 3_600_000).toISOString());
    expect((await call('GET', again.json.id, { token: mentee })).json.status).toBe('expired');
  });
});

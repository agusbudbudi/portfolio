import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EMAIL_SCHEMA } from './emailSchema';
import { countRecipients, manualBreakdown } from './emailSegments';
import { courseProgressFor } from './emailCourseProgress';
import {
  acquireSendLock, releaseSendLock, SEND_LOCK_MS,
  addSuppression, createCampaign, deleteDraft, finishIfDone, isOptedOut, listRecipients, markDeliveryProblem, markFailed,
  markSent, nextQueued, readCampaign, setOptOut, startSending, testIsCurrent, updateCampaign,
} from './emailStore';
import type { EmailCampaignData } from '../../src/types/emailCampaign';

const NOW = new Date('2026-12-09T00:00:00.000Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

let dir: string;
let db: Client;

const course = (id: string, articleIds: string[], status = 'published') => ({
  sql: `INSERT INTO qa_courses (id, status, modules) VALUES (?, ?, ?)`,
  args: [id, status, JSON.stringify([{ id: 'm1', title: 'M', items: articleIds.map((a) => ({ id: `i-${a}`, kind: 'article', articleId: a })) }])],
});
const progress = (userId: string, courseId: string, articleId: string, at: string) => ({
  sql: 'INSERT INTO qa_course_progress (user_id, course_id, article_id, completed_at) VALUES (?, ?, ?, ?)',
  args: [userId, courseId, articleId, at],
});

beforeEach(async () => {
  // A file, not :memory: — libsql opens a new connection per transaction and
  // an in-memory database would be empty on the second one.
  dir = mkdtempSync(join(tmpdir(), 'email-store-'));
  db = createClient({ url: `file:${join(dir, 'test.db')}` });
  await db.batch([
    `CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL, created_at TEXT NOT NULL)`,
    `CREATE TABLE qa_courses (id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT 'Course', status TEXT NOT NULL, modules TEXT NOT NULL)`,
    `CREATE TABLE qa_course_progress (user_id TEXT, course_id TEXT, article_id TEXT, completed_at TEXT, PRIMARY KEY (user_id, course_id, article_id))`,
    `CREATE TABLE qa_simulator_progress (user_id TEXT, project_id TEXT, PRIMARY KEY (user_id, project_id))`,
    `CREATE TABLE certificates (user_id TEXT, revoked_at TEXT)`,
    `CREATE TABLE orders (id TEXT PRIMARY KEY, user_id TEXT)`,
    ...EMAIL_SCHEMA,
  ], 'write');
  await db.batch([
    // ani: new, nothing started. budi: finished course c1. cici: half of c1, idle 10 days. dedi: half of c1, active, simulator.
    { sql: 'INSERT INTO users VALUES (?, ?, ?, ?)', args: ['ani', 'Ani@Example.com', 'Ani', daysAgo(2)] },
    { sql: 'INSERT INTO users VALUES (?, ?, ?, ?)', args: ['budi', 'budi@example.com', 'Budi', daysAgo(40)] },
    { sql: 'INSERT INTO users VALUES (?, ?, ?, ?)', args: ['cici', 'cici@example.com', 'Cici', daysAgo(40)] },
    { sql: 'INSERT INTO users VALUES (?, ?, ?, ?)', args: ['dedi', 'dedi@example.com', 'Dedi', daysAgo(40)] },
    course('c1', ['a1', 'a2']),
    course('c-draft', ['a1', 'a2', 'a3'], 'draft'),
    progress('budi', 'c1', 'a1', daysAgo(20)),
    progress('budi', 'c1', 'a2', daysAgo(19)),
    progress('cici', 'c1', 'a1', daysAgo(10)),
    progress('dedi', 'c1', 'a1', daysAgo(1)),
    { sql: 'INSERT INTO qa_simulator_progress VALUES (?, ?)', args: ['dedi', 'p1'] },
  ], 'write');
});

afterEach(() => {
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('segments', () => {
  it('counts each segment', async () => {
    expect(await countRecipients(db, { kind: 'all' }, NOW)).toBe(4);
    expect(await countRecipients(db, { kind: 'no_simulator' }, NOW)).toBe(3);
    expect(await countRecipients(db, { kind: 'no_course' }, NOW)).toBe(1);
    expect(await countRecipients(db, { kind: 'registered_recent', days: 7 }, NOW)).toBe(1);
  });

  it('course_incomplete: started but not finished, draft courses ignored', async () => {
    expect(await countRecipients(db, { kind: 'course_incomplete' }, NOW)).toBe(2);
    expect(await countRecipients(db, { kind: 'course_incomplete', courseId: 'c1', inactiveDays: 7 }, NOW)).toBe(1);
    expect(await countRecipients(db, { kind: 'course_incomplete', courseId: 'c-draft' }, NOW)).toBe(0);
    expect(await countRecipients(db, { kind: 'course_incomplete', courseId: 'missing' }, NOW)).toBe(0);
  });

  it('graduated_no_order: an active certificate and no order ever', async () => {
    await db.batch([
      { sql: 'INSERT INTO certificates VALUES (?, ?)', args: ['budi', null] },
      { sql: 'INSERT INTO certificates VALUES (?, ?)', args: ['cici', null] },
      { sql: 'INSERT INTO certificates VALUES (?, ?)', args: ['dedi', daysAgo(1)] },
      { sql: 'INSERT INTO orders VALUES (?, ?)', args: ['o1', 'cici'] },
    ], 'write');
    // budi: certificate, no order. cici: has an order. dedi: certificate revoked. ani: none.
    expect(await countRecipients(db, { kind: 'graduated_no_order' }, NOW)).toBe(1);
  });

  it('manual: only registered, sendable addresses, matched case-insensitively', async () => {
    await setOptOut('budi', true, db);
    const emails = ['ani@example.com', 'budi@example.com', 'cici@example.com', 'orang.luar@example.com'];
    expect(await countRecipients(db, { kind: 'manual', emails }, NOW)).toBe(2);
    expect(await manualBreakdown(db, emails)).toEqual({ unknown: ['orang.luar@example.com'], excluded: ['budi@example.com'] });
  });

  it('leaves out opted-out users and suppressed addresses (case-insensitive)', async () => {
    await setOptOut('budi', true, db);
    await addSuppression('ani@example.com', 'bounce', db);
    expect(await countRecipients(db, { kind: 'all' }, NOW)).toBe(2);
    await setOptOut('budi', false, db);
    expect(await countRecipients(db, { kind: 'all' }, NOW)).toBe(3);
  });
});

describe('campaign flow', () => {
  const data: EmailCampaignData = { subject: 'Lanjutkan course!', preheader: '', bodyMd: 'Hai', segment: { kind: 'all' } };

  it('creates a draft with a slug and no recipients', async () => {
    const c = await createCampaign(data, 'admin', db);
    expect(c.status).toBe('draft');
    expect(c.slug).toMatch(/^lanjutkan-course-[0-9a-f]{6}$/);
    expect(c.counts.total).toBe(0);
    expect(testIsCurrent(c)).toBe(false);
  });

  it('snapshots recipients once, sends in batches and finishes', async () => {
    const c = await createCampaign(data, 'admin', db);
    await setOptOut('budi', true, db);
    expect(await startSending(c.id, c.segment, db, NOW)).toBe(true);
    expect(await startSending(c.id, c.segment, db, NOW)).toBe(false);
    expect((await readCampaign(c.id, db))!.counts).toMatchObject({ total: 3, queued: 3 });

    const first = await nextQueued(c.id, 2, db);
    expect(first.map((r) => r.userId)).toEqual(['ani', 'cici']);
    await markSent(c.id, first.map((r, i) => ({ userId: r.userId, messageId: `m${i}` })), db);
    expect(await finishIfDone(c.id, db)).toBe(1);
    expect((await readCampaign(c.id, db))!.status).toBe('sending');

    // dedi unsubscribes before the next batch: not mailed, marked failed.
    await setOptOut('dedi', true, db);
    expect(await nextQueued(c.id, 2, db)).toEqual([]);
    expect(await finishIfDone(c.id, db)).toBe(0);

    const done = (await readCampaign(c.id, db))!;
    expect(done.status).toBe('sent');
    expect(done.sentAt).not.toBeNull();
    expect(done.counts).toMatchObject({ total: 3, sent: 2, failed: 1, queued: 0 });
  });

  it('records bounces and complaints by message id', async () => {
    const c = await createCampaign(data, 'admin', db);
    await startSending(c.id, c.segment, db, NOW);
    const queued = await nextQueued(c.id, 10, db);
    await markSent(c.id, queued.map((r) => ({ userId: r.userId, messageId: `msg-${r.userId}` })), db);
    await markDeliveryProblem('msg-ani', 'bounced', 'Permanent', db);
    await markDeliveryProblem('msg-budi', 'complained', null, db);
    const rows = await listRecipients(c.id, db);
    expect(rows.find((r) => r.userId === 'ani')).toMatchObject({ status: 'bounced', error: 'Permanent', email: 'Ani@Example.com' });
    expect(rows.find((r) => r.userId === 'budi')?.status).toBe('complained');
  });

  it('marks a rejected batch failed', async () => {
    const c = await createCampaign(data, 'admin', db);
    await startSending(c.id, c.segment, db, NOW);
    await markFailed(c.id, ['ani', 'budi'], 'Resend menolak', db);
    expect((await readCampaign(c.id, db))!.counts).toMatchObject({ failed: 2, queued: 2 });
  });

  it('lets one /send call hold a campaign at a time, and frees a stale lock', async () => {
    const c = await createCampaign(data, 'admin', db);
    expect(await acquireSendLock(c.id, db, NOW)).toBe(true);
    expect(await acquireSendLock(c.id, db, NOW)).toBe(false);
    expect(await acquireSendLock(c.id, db, new Date(NOW.getTime() + SEND_LOCK_MS + 1))).toBe(true);
    await releaseSendLock(c.id, db);
    expect(await acquireSendLock(c.id, db, NOW)).toBe(true);
  });

  it('only edits and deletes drafts', async () => {
    const c = await createCampaign(data, 'admin', db);
    expect((await updateCampaign(c.id, { ...data, subject: 'Baru' }, db)).ok).toBe(true);
    await startSending(c.id, c.segment, db, NOW);
    expect(await updateCampaign(c.id, data, db)).toEqual({ ok: false, reason: 'not_draft' });
    expect(await deleteDraft(c.id, db)).toBe('not_draft');
    expect(await updateCampaign('missing', data, db)).toEqual({ ok: false, reason: 'not_found' });
    const other = await createCampaign(data, 'admin', db);
    expect(await deleteDraft(other.id, db)).toBe('deleted');
  });

  it('keeps the first opt-out time when unsubscribing twice', async () => {
    await setOptOut('ani', true, db);
    const first = (await db.execute(`SELECT marketing_opt_out_at AS t FROM email_preferences WHERE user_id = 'ani'`)).rows[0].t;
    await new Promise((r) => setTimeout(r, 5));
    await setOptOut('ani', true, db);
    const second = (await db.execute(`SELECT marketing_opt_out_at AS t FROM email_preferences WHERE user_id = 'ani'`)).rows[0].t;
    expect(second).toBe(first);
    expect(await isOptedOut('ani', db)).toBe(true);
  });
});

describe('courseProgressFor', () => {
  it('counts each learner\'s done articles of the current course only', async () => {
    await db.batch([
      course('cp1', ['x1', 'x2', 'x3']),
      progress('u1', 'cp1', 'x1', daysAgo(1)),
      progress('u1', 'cp1', 'x2', daysAgo(1)),
      progress('u1', 'cp1', 'gone', daysAgo(1)),
      progress('u1', 'cp2', 'x3', daysAgo(1)),
    ], 'write');
    const map = await courseProgressFor(db, 'cp1', ['u1', 'u2']);
    expect(map.get('u1')).toEqual({ title: 'Course', done: 2, total: 3 });
    expect(map.get('u2')).toEqual({ title: 'Course', done: 0, total: 3 });
    expect((await courseProgressFor(db, 'missing', ['u1'])).size).toBe(0);
  });
});

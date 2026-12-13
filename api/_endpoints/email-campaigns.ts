import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'node:crypto';
import { resolveAdminSession, type SessionPayload } from '../_lib/auth.js';
import { getClient, migrate } from '../_lib/turso.js';
import { countRecipients, manualBreakdown } from '../_lib/emailSegments.js';
import { courseProgressFor } from '../_lib/emailCourseProgress.js';
import {
  acquireSendLock, createCampaign, deleteDraft, finishIfDone, listCampaigns, listRecipients, markFailed, markSent, markTestSent,
  nextQueued, readCampaign, releaseSendLock, startSending, testIsCurrent, updateCampaign, type QueuedRecipient,
} from '../_lib/emailStore.js';
import { composeEmail, siteUrlFromEnv } from '../_lib/email/compose.js';
import { emailConfigFromEnv, sendBatch, sendEmail, type EmailConfig } from '../_lib/email/resend.js';
import { renderEmail, type CourseProgressVars } from '../_lib/email/template.js';
import { validateEmailCampaignData, validateEmailSegment } from '../../src/lib/emailCampaignValidation.js';
import { campaignCourseId, EMAIL_LIMITS, type EmailCampaign, type EmailSegment, type EmailSendBatchResult } from '../../src/types/emailCampaign.js';

// Routes (admin only):
//   GET    /api/email-campaigns                    { campaigns: EmailCampaign[] }
//   POST   /api/email-campaigns                    create a draft
//   POST   /api/email-campaigns/segment-count      { segment } → { count }, plus { unknown, excluded } for a manual list
//   POST   /api/email-campaigns/preview            campaign data → { subject, html, text } for the admin's own name
//   GET    /api/email-campaigns/:id                EmailCampaign
//   PUT    /api/email-campaigns/:id                replace a draft
//   DELETE /api/email-campaigns/:id                delete a draft
//   POST   /api/email-campaigns/:id/test           send the saved draft to the admin's own address
//   POST   /api/email-campaigns/:id/send           start (draft) or continue (sending): one batch per call
//   GET    /api/email-campaigns/:id/recipients     { recipients: EmailRecipientRow[] }
//
// Sending is split into client-driven batches of up to 100 so each call stays
// well inside the Hobby plan's function time limit. A batch that fails for a
// retryable reason (rate limit, daily quota, Resend down) leaves its
// recipients queued; the admin continues later.

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function readBody(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

interface SendSetup {
  config: EmailConfig;
  unsubscribeSecret: string;
  siteUrl: string;
}

function sendSetup(res: VercelResponse): SendSetup | null {
  const config = emailConfigFromEnv();
  const unsubscribeSecret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!config || !unsubscribeSecret) {
    // Names only, never values.
    const missing = ['RESEND_API_KEY', 'EMAIL_FROM', 'EMAIL_UNSUBSCRIBE_SECRET'].filter((name) => !process.env[name]);
    res.status(500).json({
      error: 'server_not_configured',
      missing,
      message: `${missing.join(', ')} belum diisi di environment.`,
    });
    return null;
  }
  return { config, unsubscribeSecret, siteUrl: siteUrlFromEnv() };
}

async function adminRecipient(session: SessionPayload): Promise<{ userId: string; email: string; name: string } | null> {
  await migrate();
  const rows = await getClient().execute({ sql: 'SELECT id, email, name FROM users WHERE id = ?', args: [session.userId] });
  const row = rows.rows[0];
  if (!row) return null;
  return { userId: row.id as string, email: row.email as string, name: row.name as string };
}

type Recipient = QueuedRecipient & { course?: CourseProgressVars };

/** Adds each recipient's course progress when the segment names one course. */
async function withCourseProgress<T extends { userId: string }>(segment: EmailSegment, recipients: T[]): Promise<(T & { course?: CourseProgressVars })[]> {
  const courseId = campaignCourseId(segment);
  if (!courseId) return recipients;
  await migrate();
  const progress = await courseProgressFor(getClient(), courseId, recipients.map((r) => r.userId));
  return recipients.map((r) => ({ ...r, course: progress.get(r.userId) }));
}

/** Time budget for one-by-one sends, well inside the Hobby function limit. */
const SINGLE_SEND_BUDGET_MS = 20_000;

/**
 * Fallback when Resend rejects a whole batch (it validates batches as a
 * unit, so one bad address sinks all 100): send one at a time so only the
 * bad ones are marked failed. Stops at the time budget or a retryable error;
 * the rest stay queued for the next call.
 */
async function sendOneByOne(campaign: EmailCampaign, setup: SendSetup, queued: Recipient[]): Promise<string | undefined> {
  const started = Date.now();
  let lastError: string | undefined;
  for (const recipient of queued) {
    if (Date.now() - started > SINGLE_SEND_BUDGET_MS) break;
    const email = await composeEmail({ campaign, recipient, siteUrl: setup.siteUrl, unsubscribeSecret: setup.unsubscribeSecret });
    const result = await sendEmail(setup.config, email, `${campaign.id}:${recipient.userId}`);
    if (result.ok) {
      await markSent(campaign.id, [{ userId: recipient.userId, messageId: result.ids[0] ?? null }]);
    } else if (result.retryable) {
      return result.message;
    } else {
      await markFailed(campaign.id, [recipient.userId], result.message);
      lastError = result.message;
    }
  }
  return lastError ? `Sebagian penerima ditolak Resend: ${lastError}` : undefined;
}

async function sendNextBatch(campaign: EmailCampaign, setup: SendSetup): Promise<EmailSendBatchResult> {
  let error: string | undefined;
  const queued = await withCourseProgress(campaign.segment, await nextQueued(campaign.id, EMAIL_LIMITS.batchSize));
  if (queued.length > 0) {
    const emails = await Promise.all(
      queued.map((recipient) => composeEmail({ campaign, recipient, siteUrl: setup.siteUrl, unsubscribeSecret: setup.unsubscribeSecret }))
    );
    // Same recipients → same key, so a retry after a lost response is not a second delivery.
    const key = `${campaign.id}:${createHash('sha256').update(queued.map((r) => r.userId).join(',')).digest('hex')}`;
    const result = await sendBatch(setup.config, emails, key);
    if (result.ok) {
      await markSent(campaign.id, queued.map((r, i) => ({ userId: r.userId, messageId: result.ids[i] ?? null })));
    } else if (result.retryable) {
      error = result.message;
    } else {
      error = await sendOneByOne(campaign, setup, queued);
    }
  }
  const remaining = await finishIfDone(campaign.id);
  return { campaign: (await readCampaign(campaign.id))!, remaining, ...(error ? { error } : {}) };
}

async function handleSend(req: VercelRequest, res: VercelResponse, campaign: EmailCampaign) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (campaign.status === 'sent') return res.status(409).json({ error: 'already_sent', message: 'Campaign ini sudah terkirim.' });
  const setup = sendSetup(res);
  if (!setup) return;

  if (campaign.status === 'draft') {
    if (!testIsCurrent(campaign)) {
      return res.status(400).json({ error: 'test_required', message: 'Kirim test dulu setelah perubahan terakhir.' });
    }
    await migrate();
    if ((await countRecipients(getClient(), campaign.segment)) === 0) {
      return res.status(400).json({ error: 'no_recipients', message: 'Segmen ini tidak punya penerima.' });
    }
    await startSending(campaign.id, campaign.segment);
  }
  if (!(await acquireSendLock(campaign.id))) {
    return res.status(409).json({ error: 'send_in_progress', message: 'Pengiriman campaign ini sedang berjalan di tab atau proses lain.' });
  }
  try {
    const fresh = (await readCampaign(campaign.id))!;
    return res.status(200).json(await sendNextBatch(fresh, setup));
  } finally {
    await releaseSendLock(campaign.id);
  }
}

async function handleTest(req: VercelRequest, res: VercelResponse, campaign: EmailCampaign, session: SessionPayload) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (campaign.status !== 'draft') return res.status(409).json({ error: 'not_draft', message: 'Campaign sudah dikirim.' });
  const setup = sendSetup(res);
  if (!setup) return;
  const admin = await adminRecipient(session);
  if (!admin) return res.status(400).json({ error: 'no_admin_email', message: 'Akun admin tidak ditemukan.' });
  // The admin's own progress, so the test shows real numbers (often 0).
  const [recipient] = await withCourseProgress(campaign.segment, [admin]);
  const email = await composeEmail({
    campaign, recipient, siteUrl: setup.siteUrl, unsubscribeSecret: setup.unsubscribeSecret, subjectPrefix: '[TEST] ',
  });
  const result = await sendEmail(setup.config, email);
  if (!result.ok) return res.status(502).json({ error: 'send_failed', message: result.message });
  await markTestSent(campaign.id);
  return res.status(200).json({ campaign: await readCampaign(campaign.id), to: recipient.email });
}

async function handleCampaign(req: VercelRequest, res: VercelResponse, id: string, action: string | undefined, session: SessionPayload) {
  const campaign = await readCampaign(id);
  if (!campaign) return res.status(404).json({ error: 'not_found' });

  if (action === 'send') return handleSend(req, res, campaign);
  if (action === 'test') return handleTest(req, res, campaign, session);
  if (action === 'recipients') {
    if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
    return res.status(200).json({ recipients: await listRecipients(id) });
  }
  if (action) return res.status(404).json({ error: 'not_found' });

  if (req.method === 'GET') return res.status(200).json(campaign);
  if (req.method === 'PUT') {
    const result = validateEmailCampaignData(readBody(req));
    if (!result.ok) return res.status(400).json({ error: 'invalid_campaign', errors: result.errors });
    const write = await updateCampaign(id, result.value);
    if (!write.ok) {
      if (write.reason === 'not_found') return res.status(404).json({ error: 'not_found' });
      return res.status(409).json({ error: 'not_draft', message: 'Campaign yang sudah dikirim tidak bisa diubah.' });
    }
    return res.status(200).json(write.campaign);
  }
  if (req.method === 'DELETE') {
    const result = await deleteDraft(id);
    if (result === 'not_found') return res.status(404).json({ error: 'not_found' });
    if (result === 'not_draft') return res.status(409).json({ error: 'not_draft', message: 'Campaign yang sudah dikirim tidak bisa dihapus.' });
    return res.status(204).end();
  }
  return methodNotAllowed(res, 'GET, PUT, DELETE');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');

  const path = Array.isArray(req.query.path) ? req.query.path : [];
  const [first, action] = path;

  if (!first) {
    if (req.method === 'GET') return res.status(200).json({ campaigns: await listCampaigns() });
    if (req.method === 'POST') {
      const result = validateEmailCampaignData(readBody(req));
      if (!result.ok) return res.status(400).json({ error: 'invalid_campaign', errors: result.errors });
      return res.status(201).json(await createCampaign(result.value, session.userId));
    }
    return methodNotAllowed(res, 'GET, POST');
  }

  if (first === 'segment-count') {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
    const segment = validateEmailSegment(readBody(req).segment);
    if (!segment.ok) return res.status(400).json({ error: 'invalid_segment', errors: segment.errors });
    await migrate();
    const db = getClient();
    const count = await countRecipients(db, segment.value);
    if (segment.value.kind === 'manual') {
      return res.status(200).json({ count, ...(await manualBreakdown(db, segment.value.emails)) });
    }
    return res.status(200).json({ count });
  }

  if (first === 'preview') {
    if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
    const result = validateEmailCampaignData(readBody(req));
    if (!result.ok) return res.status(400).json({ error: 'invalid_campaign', errors: result.errors });
    const me = await adminRecipient(session);
    const [course] = me ? await withCourseProgress(result.value.segment, [me]) : [];
    const siteUrl = siteUrlFromEnv();
    const rendered = renderEmail({
      ...result.value,
      campaignSlug: 'preview',
      recipient: { name: me?.name ?? 'Teman', course: course?.course },
      unsubscribeUrl: `${siteUrl}/email/unsubscribe`,
      siteUrl,
    });
    return res.status(200).json(rendered);
  }

  if (!ID_RE.test(first)) return res.status(404).json({ error: 'not_found' });
  return handleCampaign(req, res, first, action, session);
}

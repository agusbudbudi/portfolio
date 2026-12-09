// Email broadcast persistence. Every function takes an optional db client so
// tests can run the whole flow on an in-memory database; in the app it falls
// back to the migrated Turso client.
import type { Client, InStatement } from '@libsql/client';
import { getClient, migrate } from './turso.js';
import { recipientWhere, SENDABLE_SQL } from './emailSegments.js';
import {
  EMPTY_RECIPIENT_COUNTS, type EmailCampaign, type EmailCampaignData, type EmailCampaignStatus,
  type EmailRecipientCounts, type EmailRecipientRow, type EmailRecipientStatus, type EmailSegment,
} from '../../src/types/emailCampaign.js';

async function conn(db?: Client): Promise<Client> {
  if (db) return db;
  await migrate();
  return getClient();
}

const RECIPIENT_STATUSES: EmailRecipientStatus[] = ['queued', 'sent', 'failed', 'bounced', 'complained'];

// ---------- campaigns ----------

function slugify(subject: string): string {
  const base = subject
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return `${base || 'campaign'}-${crypto.randomUUID().slice(0, 6)}`;
}

function toCampaign(row: Record<string, unknown>, counts: EmailRecipientCounts): EmailCampaign {
  return {
    id: row.id as string,
    slug: row.slug as string,
    subject: row.subject as string,
    preheader: (row.preheader as string) ?? '',
    bodyMd: row.body_md as string,
    ...(row.cta_label ? { ctaLabel: row.cta_label as string, ctaUrl: row.cta_url as string } : {}),
    segment: JSON.parse(row.segment as string) as EmailSegment,
    status: row.status as EmailCampaignStatus,
    createdBy: row.created_by as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    testSentAt: (row.test_sent_at as string | null) ?? null,
    sentAt: (row.sent_at as string | null) ?? null,
    counts,
  };
}

async function countsFor(db: Client, campaignIds: string[]): Promise<Map<string, EmailRecipientCounts>> {
  const out = new Map<string, EmailRecipientCounts>();
  if (campaignIds.length === 0) return out;
  const rows = await db.execute({
    sql: `SELECT campaign_id, status, COUNT(*) AS n FROM email_campaign_recipients
          WHERE campaign_id IN (${campaignIds.map(() => '?').join(', ')}) GROUP BY campaign_id, status`,
    args: campaignIds,
  });
  for (const r of rows.rows) {
    const id = r.campaign_id as string;
    const counts = out.get(id) ?? { ...EMPTY_RECIPIENT_COUNTS };
    const status = r.status as EmailRecipientStatus;
    const n = Number(r.n);
    if (RECIPIENT_STATUSES.includes(status)) counts[status] += n;
    counts.total += n;
    out.set(id, counts);
  }
  return out;
}

export async function listCampaigns(db?: Client): Promise<EmailCampaign[]> {
  const c = await conn(db);
  const rows = await c.execute('SELECT * FROM email_campaigns ORDER BY created_at DESC');
  const counts = await countsFor(c, rows.rows.map((r) => r.id as string));
  return rows.rows.map((r) => toCampaign(r as Record<string, unknown>, counts.get(r.id as string) ?? { ...EMPTY_RECIPIENT_COUNTS }));
}

export async function readCampaign(id: string, db?: Client): Promise<EmailCampaign | null> {
  const c = await conn(db);
  const rows = await c.execute({ sql: 'SELECT * FROM email_campaigns WHERE id = ?', args: [id] });
  const row = rows.rows[0];
  if (!row) return null;
  const counts = await countsFor(c, [id]);
  return toCampaign(row as Record<string, unknown>, counts.get(id) ?? { ...EMPTY_RECIPIENT_COUNTS });
}

export async function createCampaign(data: EmailCampaignData, createdBy: string, db?: Client): Promise<EmailCampaign> {
  const c = await conn(db);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await c.execute({
    sql: `INSERT INTO email_campaigns (id, slug, subject, preheader, body_md, cta_label, cta_url, segment, status, created_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    args: [id, slugify(data.subject), data.subject, data.preheader, data.bodyMd, data.ctaLabel ?? null, data.ctaUrl ?? null,
      JSON.stringify(data.segment), createdBy, now, now],
  });
  return (await readCampaign(id, c))!;
}

export type DraftWrite = { ok: true; campaign: EmailCampaign } | { ok: false; reason: 'not_found' | 'not_draft' };

export async function updateCampaign(id: string, data: EmailCampaignData, db?: Client): Promise<DraftWrite> {
  const c = await conn(db);
  const result = await c.execute({
    sql: `UPDATE email_campaigns SET subject = ?, preheader = ?, body_md = ?, cta_label = ?, cta_url = ?, segment = ?, updated_at = ?
          WHERE id = ? AND status = 'draft'`,
    args: [data.subject, data.preheader, data.bodyMd, data.ctaLabel ?? null, data.ctaUrl ?? null, JSON.stringify(data.segment),
      new Date().toISOString(), id],
  });
  if (result.rowsAffected === 0) {
    return { ok: false, reason: (await readCampaign(id, c)) ? 'not_draft' : 'not_found' };
  }
  return { ok: true, campaign: (await readCampaign(id, c))! };
}

export async function deleteDraft(id: string, db?: Client): Promise<'deleted' | 'not_found' | 'not_draft'> {
  const c = await conn(db);
  const result = await c.execute({ sql: `DELETE FROM email_campaigns WHERE id = ? AND status = 'draft'`, args: [id] });
  if (result.rowsAffected > 0) return 'deleted';
  return (await readCampaign(id, c)) ? 'not_draft' : 'not_found';
}

export async function markTestSent(id: string, db?: Client): Promise<void> {
  const c = await conn(db);
  await c.execute({ sql: 'UPDATE email_campaigns SET test_sent_at = ? WHERE id = ?', args: [new Date().toISOString(), id] });
}

/** A test send counts only when it was made after the last edit. */
export const testIsCurrent = (campaign: Pick<EmailCampaign, 'testSentAt' | 'updatedAt'>) =>
  !!campaign.testSentAt && campaign.testSentAt >= campaign.updatedAt;

// ---------- sending ----------

/**
 * Draft → sending, and snapshots the recipients, in one transaction. Only the
 * call that flips the status inserts; a second concurrent call inserts
 * nothing (the INSERT is gated on the row the first one wrote).
 */
export async function startSending(id: string, segment: EmailSegment, db?: Client, now = new Date()): Promise<boolean> {
  const c = await conn(db);
  const where = await recipientWhere(c, segment, now);
  const results = await c.batch([
    { sql: `UPDATE email_campaigns SET status = 'sending' WHERE id = ? AND status = 'draft'`, args: [id] },
    {
      sql: `INSERT OR IGNORE INTO email_campaign_recipients (campaign_id, user_id, email, name, status)
            SELECT ?, u.id, u.email, u.name, 'queued' FROM users u
            WHERE changes() = 1 AND ${where.sql}`,
      args: [id, ...where.args],
    },
  ], 'write');
  return results[0].rowsAffected === 1;
}

/** Longer than one batch can run, so a crashed call frees the campaign on its own. */
export const SEND_LOCK_MS = 90_000;

/**
 * Claims the campaign for one /send call. Two calls at once would pick the
 * same queued rows; the loser gets false and must not send.
 */
export async function acquireSendLock(campaignId: string, db?: Client, now = new Date()): Promise<boolean> {
  const c = await conn(db);
  const result = await c.execute({
    sql: `UPDATE email_campaigns SET send_lock_until = ?
          WHERE id = ? AND (send_lock_until IS NULL OR send_lock_until < ?)`,
    args: [new Date(now.getTime() + SEND_LOCK_MS).toISOString(), campaignId, now.toISOString()],
  });
  return result.rowsAffected === 1;
}

export async function releaseSendLock(campaignId: string, db?: Client): Promise<void> {
  const c = await conn(db);
  await c.execute({ sql: 'UPDATE email_campaigns SET send_lock_until = NULL WHERE id = ?', args: [campaignId] });
}

export interface QueuedRecipient {
  userId: string;
  email: string;
  name: string;
}

/**
 * The next recipients to mail. Anyone who unsubscribed or bounced since the
 * snapshot is marked failed first, so they are never mailed.
 */
export async function nextQueued(campaignId: string, limit: number, db?: Client): Promise<QueuedRecipient[]> {
  const c = await conn(db);
  await c.execute({
    sql: `UPDATE email_campaign_recipients SET status = 'failed', error = 'Berhenti berlangganan atau alamat diblokir sebelum terkirim'
          WHERE campaign_id = ? AND status = 'queued'
            AND user_id IN (SELECT u.id FROM users u WHERE NOT (${SENDABLE_SQL}))`,
    args: [campaignId],
  });
  const rows = await c.execute({
    sql: `SELECT user_id, email, name FROM email_campaign_recipients
          WHERE campaign_id = ? AND status = 'queued' ORDER BY user_id LIMIT ?`,
    args: [campaignId, limit],
  });
  return rows.rows.map((r) => ({ userId: r.user_id as string, email: r.email as string, name: r.name as string }));
}

export async function markSent(campaignId: string, sent: { userId: string; messageId: string | null }[], db?: Client): Promise<void> {
  if (sent.length === 0) return;
  const c = await conn(db);
  const now = new Date().toISOString();
  const statements: InStatement[] = sent.map((s) => ({
    sql: `UPDATE email_campaign_recipients SET status = 'sent', provider_message_id = ?, sent_at = ?, error = NULL
          WHERE campaign_id = ? AND user_id = ? AND status = 'queued'`,
    args: [s.messageId, now, campaignId, s.userId],
  }));
  await c.batch(statements, 'write');
}

export async function markFailed(campaignId: string, userIds: string[], error: string, db?: Client): Promise<void> {
  if (userIds.length === 0) return;
  const c = await conn(db);
  await c.execute({
    sql: `UPDATE email_campaign_recipients SET status = 'failed', error = ?
          WHERE campaign_id = ? AND status = 'queued' AND user_id IN (${userIds.map(() => '?').join(', ')})`,
    args: [error.slice(0, 500), campaignId, ...userIds],
  });
}

/** Sending → sent once nobody is queued. Returns how many are still queued. */
export async function finishIfDone(campaignId: string, db?: Client): Promise<number> {
  const c = await conn(db);
  const rows = await c.execute({
    sql: `SELECT COUNT(*) AS n FROM email_campaign_recipients WHERE campaign_id = ? AND status = 'queued'`,
    args: [campaignId],
  });
  const remaining = Number(rows.rows[0]?.n ?? 0);
  if (remaining === 0) {
    await c.execute({
      sql: `UPDATE email_campaigns SET status = 'sent', sent_at = ? WHERE id = ? AND status = 'sending'`,
      args: [new Date().toISOString(), campaignId],
    });
  }
  return remaining;
}

export async function listRecipients(campaignId: string, db?: Client): Promise<EmailRecipientRow[]> {
  const c = await conn(db);
  const rows = await c.execute({
    sql: `SELECT user_id, name, email, status, sent_at, error FROM email_campaign_recipients
          WHERE campaign_id = ? ORDER BY name COLLATE NOCASE`,
    args: [campaignId],
  });
  return rows.rows.map((r) => ({
    userId: r.user_id as string,
    name: r.name as string,
    email: r.email as string,
    status: r.status as EmailRecipientStatus,
    sentAt: (r.sent_at as string | null) ?? null,
    error: (r.error as string | null) ?? null,
  }));
}

// ---------- delivery events, suppression, preferences ----------

export async function addSuppression(email: string, reason: 'bounce' | 'complaint' | 'manual', db?: Client): Promise<void> {
  const c = await conn(db);
  await c.execute({
    sql: 'INSERT OR IGNORE INTO email_suppressions (email, reason, created_at) VALUES (?, ?, ?)',
    args: [email.trim().toLowerCase(), reason, new Date().toISOString()],
  });
}

/** Bounce / complaint reported for one sent message. */
export async function markDeliveryProblem(
  messageId: string,
  status: Extract<EmailRecipientStatus, 'bounced' | 'complained'>,
  error: string | null,
  db?: Client
): Promise<void> {
  const c = await conn(db);
  await c.execute({
    sql: `UPDATE email_campaign_recipients SET status = ?, error = ? WHERE provider_message_id = ?`,
    args: [status, error?.slice(0, 500) ?? null, messageId],
  });
}

export async function userExists(userId: string, db?: Client): Promise<boolean> {
  const c = await conn(db);
  const rows = await c.execute({ sql: 'SELECT 1 FROM users WHERE id = ?', args: [userId] });
  return rows.rows.length > 0;
}

export async function isOptedOut(userId: string, db?: Client): Promise<boolean> {
  const c = await conn(db);
  const rows = await c.execute({
    sql: 'SELECT marketing_opt_out_at FROM email_preferences WHERE user_id = ?',
    args: [userId],
  });
  return !!rows.rows[0]?.marketing_opt_out_at;
}

export async function setOptOut(userId: string, optedOut: boolean, db?: Client): Promise<void> {
  const c = await conn(db);
  const now = new Date().toISOString();
  // Keep the first opt-out time when it is repeated (one-click + footer link).
  await c.execute({
    sql: `INSERT INTO email_preferences (user_id, marketing_opt_out_at, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            marketing_opt_out_at = CASE WHEN excluded.marketing_opt_out_at IS NULL THEN NULL
                                        ELSE COALESCE(email_preferences.marketing_opt_out_at, excluded.marketing_opt_out_at) END,
            updated_at = excluded.updated_at`,
    args: [userId, optedOut ? now : null, now],
  });
}

// Email broadcast tables. Run by migrate() in turso.ts; exported on its own
// so tests can create them on an in-memory database.
export const EMAIL_SCHEMA: string[] = [
  // One row per user who changed their broadcast preference. No row = subscribed.
  `CREATE TABLE IF NOT EXISTS email_preferences (
    user_id TEXT PRIMARY KEY,
    marketing_opt_out_at TEXT,
    updated_at TEXT NOT NULL
  )`,
  // Addresses never mailed again: hard bounce, spam complaint. Lowercased.
  `CREATE TABLE IF NOT EXISTS email_suppressions (
    email TEXT PRIMARY KEY,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS email_campaigns (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    subject TEXT NOT NULL,
    preheader TEXT NOT NULL DEFAULT '',
    body_md TEXT NOT NULL,
    cta_label TEXT,
    cta_url TEXT,
    segment TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    test_sent_at TEXT,
    sent_at TEXT,
    send_lock_until TEXT
  )`,
  // Snapshot of who a campaign goes to, taken when sending starts, with the
  // delivery status of each. Name and email are copied so the history stays
  // readable if the account changes later.
  `CREATE TABLE IF NOT EXISTS email_campaign_recipients (
    campaign_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    provider_message_id TEXT,
    error TEXT,
    sent_at TEXT,
    PRIMARY KEY (campaign_id, user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS email_campaign_recipients_status ON email_campaign_recipients(campaign_id, status)`,
  `CREATE INDEX IF NOT EXISTS email_campaign_recipients_message
    ON email_campaign_recipients(provider_message_id) WHERE provider_message_id IS NOT NULL`,
];

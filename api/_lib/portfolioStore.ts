// Read/write mentee portfolio records in Turso. Unlike topics/mentors/
// booking-rules (single JSON document per key) or bookings (whole-array
// replace), portfolios is a real per-row table where each mentee gets one
// row — expected to grow to hundreds of rows, so every mutation targets one
// row by id instead of replacing an entire array.
import type { Row } from '@libsql/client';
import type { PortfolioData, PortfolioRecord, PortfolioStatus, PortfolioSummary } from '../../src/types/portfolio';
import { getClient, migrate } from './turso.js';

export type PortfolioWriteResult =
  | { ok: true; record: PortfolioRecord }
  | { ok: false; reason: 'conflict'; current: PortfolioRecord | null }
  | { ok: false; reason: 'not_found' };

// CV: one source, the owner's account (users.cv_url, shared with Profile).
// Reads put it into data.profile.cvUrl, so every reader (themes, editor,
// mentor view, bot HTML) keeps using that field; writes move it back to the
// account and keep it out of the stored JSON. An owned row saved before
// cv_url existed still carries its old copy, used only while the account has
// none. Rows without an owner (admin-made) keep the CV in their JSON.
const SELECT_WITH_CV = 'SELECT p.*, u.cv_url AS account_cv_url FROM portfolios p LEFT JOIN users u ON u.id = p.owner_id';

function withAccountCv(data: PortfolioData, accountCv: string | null, owned: boolean): PortfolioData {
  if (!owned || !accountCv || !data.profile) return data;
  return { ...data, profile: { ...data.profile, cvUrl: accountCv } };
}

/** Stored JSON for an owned row: the CV lives on the account instead. */
function withoutCv(data: PortfolioData): PortfolioData {
  if (!data.profile || data.profile.cvUrl === undefined) return data;
  const profile = { ...data.profile };
  delete profile.cvUrl;
  return { ...data, profile };
}

const accountCvOf = (data: PortfolioData): string | null => data.profile?.cvUrl?.trim() || null;

function rowToRecord(row: Row): PortfolioRecord {
  const ownerId = (row.owner_id as string | null) ?? null;
  return {
    id: row.id as string,
    slug: row.slug as string,
    status: row.status as PortfolioStatus,
    data: withAccountCv(JSON.parse(row.data as string) as PortfolioData, (row.account_cv_url as string | null) ?? null, ownerId !== null),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    ownerId: (row.owner_id as string | null) ?? null,
  };
}

function rowToSummary(row: Row): PortfolioSummary {
  const data = JSON.parse(row.data as string) as PortfolioData;
  return {
    id: row.id as string,
    slug: row.slug as string,
    status: row.status as PortfolioStatus,
    name: data.profile?.name ?? '',
    photo: data.profile?.photo,
    updatedAt: row.updated_at as string,
    ownerId: (row.owner_id as string | null) ?? null,
  };
}

export async function listPortfolios(): Promise<PortfolioSummary[]> {
  await migrate();
  const db = getClient();
  const result = await db.execute('SELECT id, slug, status, data, updated_at, owner_id FROM portfolios ORDER BY updated_at DESC');
  return result.rows.map(rowToSummary);
}

export async function readPortfolioBySlug(slug: string): Promise<PortfolioRecord | null> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: `${SELECT_WITH_CV} WHERE p.slug = ?`, args: [slug] });
  const row = result.rows[0];
  return row ? rowToRecord(row) : null;
}

export async function readPortfolioById(id: string): Promise<PortfolioRecord | null> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: `${SELECT_WITH_CV} WHERE p.id = ?`, args: [id] });
  const row = result.rows[0];
  return row ? rowToRecord(row) : null;
}

export async function readPortfolioByOwnerId(ownerId: string): Promise<PortfolioRecord | null> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: `${SELECT_WITH_CV} WHERE p.owner_id = ?`, args: [ownerId] });
  const row = result.rows[0];
  return row ? rowToRecord(row) : null;
}

export async function isSlugTaken(slug: string, excludeId?: string): Promise<boolean> {
  await migrate();
  const db = getClient();
  const result = await db.execute({
    sql: excludeId ? 'SELECT 1 FROM portfolios WHERE slug = ? AND id != ?' : 'SELECT 1 FROM portfolios WHERE slug = ?',
    args: excludeId ? [slug, excludeId] : [slug],
  });
  return result.rows.length > 0;
}

export async function createPortfolio(
  slug: string,
  status: PortfolioStatus,
  data: PortfolioData,
  ownerId: string | null = null
): Promise<PortfolioRecord> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const insert = {
    sql: `INSERT INTO portfolios (id, slug, mentee_name, status, data, owner_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, slug, data.profile.name, status, JSON.stringify(ownerId ? withoutCv(data) : data), ownerId, now, now],
  };
  if (ownerId) {
    await db.batch([insert, { sql: 'UPDATE users SET cv_url = ? WHERE id = ?', args: [accountCvOf(data), ownerId] }], 'write');
  } else {
    await db.execute(insert);
  }
  return { id, slug, status, data, createdAt: now, updatedAt: now, ownerId };
}

// Per-row compare-and-swap: only applies the write if the stored updated_at
// still matches what the caller last read. Mirrors casWriteDocument's intent
// in configStore.ts but against a real table row instead of a key-value doc.
export async function updatePortfolio(
  id: string,
  slug: string,
  status: PortfolioStatus,
  data: PortfolioData,
  expectedUpdatedAt: string
): Promise<PortfolioWriteResult> {
  await migrate();
  const db = getClient();
  const updatedAt = new Date().toISOString();
  // Owner decides where the CV goes; it never changes on update.
  const owner = await db.execute({ sql: 'SELECT owner_id FROM portfolios WHERE id = ?', args: [id] });
  const ownerId = (owner.rows[0]?.owner_id as string | null | undefined) ?? null;
  const write = {
    sql: `UPDATE portfolios SET slug = ?, mentee_name = ?, status = ?, data = ?, updated_at = ?
          WHERE id = ? AND updated_at IS ?
          RETURNING created_at, owner_id`,
    args: [slug, data.profile.name, status, JSON.stringify(ownerId ? withoutCv(data) : data), updatedAt, id, expectedUpdatedAt],
  };
  // The account update only applies when the CAS write did (same batch, and
  // it checks the new updated_at), so a conflicting save never moves the CV.
  const [result] = ownerId
    ? await db.batch([
      write,
      {
        sql: 'UPDATE users SET cv_url = ? WHERE id = ? AND EXISTS (SELECT 1 FROM portfolios WHERE id = ? AND updated_at = ?)',
        args: [accountCvOf(data), ownerId, id, updatedAt],
      },
    ], 'write')
    : [await db.execute(write)];
  const row = result.rows[0];
  if (!row) {
    const current = await readPortfolioById(id);
    if (!current) return { ok: false, reason: 'not_found' };
    return { ok: false, reason: 'conflict', current };
  }
  return {
    ok: true,
    record: {
      id, slug, status, data, createdAt: row.created_at as string, updatedAt,
      ownerId: (row.owner_id as string | null) ?? null,
    },
  };
}

export async function deletePortfolio(id: string): Promise<void> {
  await migrate();
  const db = getClient();
  await db.execute({ sql: 'DELETE FROM portfolios WHERE id = ?', args: [id] });
}

// Read/write user identity rows in Turso. One row per Google account,
// keyed by the stable `sub` claim — mirrors the row-table pattern in
// portfolioStore.ts (ISO timestamps), but `id` is a short 5-digit number
// (not a UUID) since it's user-facing here (admin Users list).
import type { Client, Row } from '@libsql/client';
import { getClient, migrate } from './turso.js';
import { forgetSessionRoles } from './auth.js';
import type { OnboardingStatus } from '../../src/types/onboarding.js';

export interface UserRecord {
  id: string;
  googleSub: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  roles: string[];
  onboardingStatus: OnboardingStatus;
  /** Latest name from Google (null for rows not logged in since Profile shipped). */
  googleName: string | null;
  /** True once the user chose their own name; login then keeps it. */
  nameEdited: boolean;
  /** CV (public Blob URL), shared with the portfolio. */
  cvUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

// NULL = account created before onboarding shipped → treated as done, so
// existing users never get the onboarding flow (PRD FR-2).
export function toOnboardingStatus(value: unknown): OnboardingStatus {
  return value === 'pending' || value === 'skipped' ? value : 'completed';
}

function rowToUser(row: Row): UserRecord {
  return {
    id: row.id as string,
    googleSub: row.google_sub as string,
    email: row.email as string,
    name: row.name as string,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    roles: JSON.parse(row.roles as string) as string[],
    onboardingStatus: toOnboardingStatus(row.onboarding_status),
    googleName: (row.google_name as string | null) ?? null,
    nameEdited: row.name_edited_at != null,
    cvUrl: (row.cv_url as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export async function listUsers(): Promise<UserRecord[]> {
  await migrate();
  const db = getClient();
  const result = await db.execute('SELECT * FROM users ORDER BY updated_at DESC');
  return result.rows.map(rowToUser);
}

// 5-digit numeric id (10000-99999) — collision-checked against the table
// since the space is small enough to matter, unlike a UUID.
async function generateUniqueUserId(db: Client): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = String(Math.floor(10000 + Math.random() * 90000));
    const existing = await db.execute({ sql: 'SELECT 1 FROM users WHERE id = ?', args: [candidate] });
    if (existing.rows.length === 0) return candidate;
  }
  throw new Error('Gagal membuat user id unik, coba lagi.');
}

export interface UpsertUserInput {
  googleSub: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

// Creates a user on first login, or refreshes identity fields (name/email/
// avatar can change on Google's side) on every subsequent login. Never
// touches `roles` on conflict — role grants are a manual admin action and
// must survive re-logins untouched. `name` follows Google only while the
// user hasn't edited it (`name_edited_at` NULL); `google_name` always does,
// so "Pakai nama dari Google" can switch back without a re-login.
export async function upsertUserByGoogleSub(input: UpsertUserInput): Promise<UserRecord> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const id = await generateUniqueUserId(db);
  const result = await db.execute({
    sql: `INSERT INTO users (id, google_sub, email, name, google_name, avatar_url, roles, onboarding_status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, '["mentee"]', 'pending', ?, ?)
          ON CONFLICT(google_sub) DO UPDATE SET
            email = excluded.email,
            name = CASE WHEN users.name_edited_at IS NULL THEN excluded.name ELSE users.name END,
            google_name = excluded.google_name,
            avatar_url = excluded.avatar_url,
            updated_at = excluded.updated_at
          RETURNING *`,
    args: [id, input.googleSub, input.email, input.name, input.name, input.avatarUrl ?? null, now, now],
  });
  return rowToUser(result.rows[0]);
}

// Union-adds a role (never removes) — used when a mentor application gets
// verified, so the mentor's own account can pass session.roles checks that
// gate mentor-only UI/actions. No-op if the user already has the role.
export async function grantRole(userId: string, role: string): Promise<void> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: 'SELECT roles FROM users WHERE id = ?', args: [userId] });
  const row = result.rows[0];
  if (!row) return;
  const roles = JSON.parse(row.roles as string) as string[];
  if (roles.includes(role)) return;
  const now = new Date().toISOString();
  await db.execute({
    sql: 'UPDATE users SET roles = ?, updated_at = ? WHERE id = ?',
    args: [JSON.stringify([...roles, role]), now, userId],
  });
  forgetSessionRoles(userId);
}

export async function readUserById(userId: string): Promise<UserRecord | null> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: 'SELECT * FROM users WHERE id = ?', args: [userId] });
  return result.rows[0] ? rowToUser(result.rows[0]) : null;
}

/** Sets a user-chosen name (already validated); login stops overwriting it. */
export async function updateUserName(userId: string, name: string): Promise<UserRecord | null> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const result = await db.execute({
    sql: 'UPDATE users SET name = ?, name_edited_at = ?, updated_at = ? WHERE id = ? RETURNING *',
    args: [name, now, now, userId],
  });
  return result.rows[0] ? rowToUser(result.rows[0]) : null;
}

/**
 * Back to the Google name: `name` = the last `google_name` (unchanged when
 * that isn't known yet, i.e. no login since Profile shipped; the next login
 * syncs it) and login follows Google again.
 */
export async function resetUserName(userId: string): Promise<UserRecord | null> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const result = await db.execute({
    sql: 'UPDATE users SET name = COALESCE(google_name, name), name_edited_at = NULL, updated_at = ? WHERE id = ? RETURNING *',
    args: [now, userId],
  });
  return result.rows[0] ? rowToUser(result.rows[0]) : null;
}

/**
 * Sets or clears the account CV and drops any older copy kept in the owner's
 * portfolio JSON (before cv_url existed), so a removed CV can't come back
 * through portfolioStore's fallback. One batch: both or neither.
 */
export async function setUserCv(userId: string, cvUrl: string | null): Promise<UserRecord | null> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const [updated] = await db.batch([
    { sql: 'UPDATE users SET cv_url = ?, updated_at = ? WHERE id = ? RETURNING *', args: [cvUrl, now, userId] },
    { sql: "UPDATE portfolios SET data = json_remove(data, '$.profile.cvUrl') WHERE owner_id = ? AND json_extract(data, '$.profile.cvUrl') IS NOT NULL", args: [userId] },
  ], 'write');
  return updated.rows[0] ? rowToUser(updated.rows[0]) : null;
}

// Read/write community membership in Turso. Status changes are guarded by the
// current status in the WHERE clause, so two admins (or a double click) can't
// push a row through the same transition twice.
import type { Row } from '@libsql/client';
import { getClient, migrate } from './turso.js';
import { GUIDELINES_VERSION, MEMBER_ACTIONS } from '../../src/lib/community.js';
import type {
  CommunityMemberAction,
  CommunityMemberPreview,
  CommunityMemberRecord,
  CommunityVisibility,
  MembershipStatus,
} from '../../src/types/community.js';

export const COMMUNITY_ID = 'main';

export interface MembershipRecord {
  status: MembershipStatus;
  requestedAt: string;
  decidedAt: string | null;
  lastSeenAt: string | null;
  mutedUntil: string | null;
  decisionReason: string | null;
}

export async function readVisibility(): Promise<CommunityVisibility> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT visibility FROM communities WHERE id = ?', args: [COMMUNITY_ID] });
  return result.rows[0]?.visibility === 'public' ? 'public' : 'admin';
}

export async function writeVisibility(visibility: CommunityVisibility): Promise<void> {
  await migrate();
  await getClient().execute({ sql: 'UPDATE communities SET visibility = ? WHERE id = ?', args: [visibility, COMMUNITY_ID] });
}

export async function readMembership(userId: string): Promise<MembershipRecord | null> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT status, requested_at, decided_at, last_seen_at, muted_until, decision_reason FROM community_members WHERE community_id = ? AND user_id = ?',
    args: [COMMUNITY_ID, userId],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    status: row.status as MembershipStatus,
    requestedAt: row.requested_at as string,
    decidedAt: (row.decided_at as string | null) ?? null,
    lastSeenAt: (row.last_seen_at as string | null) ?? null,
    mutedUntil: (row.muted_until as string | null) ?? null,
    decisionReason: (row.decision_reason as string | null) ?? null,
  };
}

export async function countByStatus(status: MembershipStatus): Promise<number> {
  await migrate();
  const result = await getClient().execute({
    sql: 'SELECT COUNT(*) AS count FROM community_members WHERE community_id = ? AND status = ?',
    args: [COMMUNITY_ID, status],
  });
  return Number(result.rows[0]?.count ?? 0);
}

/**
 * Creates or reopens a join request. `previous` is the status the caller saw
 * (null = no row); returns false when the row changed in between.
 */
export async function saveJoinRequest(userId: string, answer: string, previous: MembershipStatus | null): Promise<boolean> {
  await migrate();
  const db = getClient();
  const now = new Date().toISOString();
  const result = previous === null
    ? await db.execute({
        sql: `INSERT OR IGNORE INTO community_members
                (community_id, user_id, status, join_answer, guidelines_version, guidelines_accepted_at, requested_at)
              VALUES (?, ?, 'pending', ?, ?, ?, ?)`,
        args: [COMMUNITY_ID, userId, answer, GUIDELINES_VERSION, now, now],
      })
    : await db.execute({
        sql: `UPDATE community_members SET status = 'pending', join_answer = ?, guidelines_version = ?,
                guidelines_accepted_at = ?, requested_at = ?, decided_at = NULL, decided_by = NULL, last_seen_at = NULL, decision_reason = NULL
              WHERE community_id = ? AND user_id = ? AND status = ?`,
        args: [answer, GUIDELINES_VERSION, now, now, COMMUNITY_ID, userId, previous],
      });
  return result.rowsAffected > 0;
}

/**
 * Withdraws a pending request. Someone who was a member before goes back to
 * 'left' instead of losing the row, which holds their mute.
 */
export async function cancelRequest(userId: string): Promise<boolean> {
  await migrate();
  const db = getClient();
  const kept = await db.execute({
    sql: `UPDATE community_members SET status = 'left', decided_at = ?
          WHERE community_id = ? AND user_id = ? AND status = 'pending'
            AND (last_read_message_id IS NOT NULL OR muted_until IS NOT NULL)`,
    args: [new Date().toISOString(), COMMUNITY_ID, userId],
  });
  if (kept.rowsAffected > 0) return true;
  const removed = await db.execute({
    sql: `DELETE FROM community_members WHERE community_id = ? AND user_id = ? AND status = 'pending'`,
    args: [COMMUNITY_ID, userId],
  });
  return removed.rowsAffected > 0;
}

export async function leaveCommunity(userId: string): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE community_members SET status = 'left', decided_at = ?, decided_by = NULL
          WHERE community_id = ? AND user_id = ? AND status = 'approved'`,
    args: [new Date().toISOString(), COMMUNITY_ID, userId],
  });
  return result.rowsAffected > 0;
}

/** Approved members plus admins (who are in the group by role). */
export async function countParticipants(): Promise<number> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT COUNT(*) AS count FROM users
          WHERE roles LIKE '%"admin"%'
             OR id IN (SELECT user_id FROM community_members WHERE community_id = ? AND status = 'approved')`,
    args: [COMMUNITY_ID],
  });
  return Number(result.rows[0]?.count ?? 0);
}

/** Latest approved members, newest first. Admins never "joined", so they aren't listed. */
export async function listRecentMembers(limit = 3): Promise<CommunityMemberPreview[]> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT u.name, u.avatar_url FROM community_members m JOIN users u ON u.id = m.user_id
          WHERE m.community_id = ? AND m.status = 'approved' AND u.roles NOT LIKE '%"admin"%'
          ORDER BY m.decided_at DESC LIMIT ?`,
    args: [COMMUNITY_ID, limit],
  });
  return result.rows.map((row) => ({
    name: (row.name as string | null) ?? 'Pengguna',
    avatarUrl: (row.avatar_url as string | null) ?? null,
  }));
}

async function readLastReadId(userId: string, isAdmin: boolean): Promise<number> {
  await migrate();
  const table = isAdmin ? 'community_admin_reads' : 'community_members';
  const result = await getClient().execute({
    sql: `SELECT last_read_message_id AS id FROM ${table} WHERE community_id = ? AND user_id = ?`,
    args: [COMMUNITY_ID, userId],
  });
  return Number(result.rows[0]?.id ?? 0);
}

export async function readReadState(userId: string, isAdmin: boolean): Promise<{ firstUnreadId: number | null; latestId: number }> {
  const lastReadId = await readLastReadId(userId, isAdmin);
  const result = await getClient().execute({
    sql: `SELECT
            (SELECT MIN(id) FROM community_messages
              WHERE community_id = ? AND thread_root_id IS NULL AND deleted_at IS NULL AND user_id != ? AND id > ?) AS first_unread,
            (SELECT MAX(id) FROM community_messages WHERE community_id = ?) AS latest`,
    args: [COMMUNITY_ID, userId, lastReadId, COMMUNITY_ID],
  });
  const row = result.rows[0];
  return { firstUnreadId: row.first_unread === null ? null : Number(row.first_unread), latestId: Number(row.latest ?? 0) };
}

export async function readUnreadCount(userId: string, isAdmin = false): Promise<number> {
  await migrate();
  const table = isAdmin ? 'community_admin_reads' : 'community_members';
  const result = await getClient().execute({
    sql: `SELECT COUNT(*) AS count FROM community_messages
          WHERE community_id = ? AND user_id != ? AND deleted_at IS NULL AND id > COALESCE(
            (SELECT last_read_message_id FROM ${table} WHERE community_id = ? AND user_id = ?), 0)`,
    args: [COMMUNITY_ID, userId, COMMUNITY_ID, userId],
  });
  return Number(result.rows[0]?.count ?? 0);
}

// Never past the newest message, so a bad client value can't hide future ones.
const CAPPED = 'MIN(?, COALESCE((SELECT MAX(id) FROM community_messages), 0))';

/** Only moves forward. */
export async function markRead(userId: string, lastReadId: number, isAdmin = false): Promise<void> {
  await migrate();
  const db = getClient();
  if (isAdmin) {
    await db.execute({
      sql: `INSERT INTO community_admin_reads (community_id, user_id, last_read_message_id) VALUES (?, ?, ${CAPPED})
            ON CONFLICT(community_id, user_id) DO UPDATE SET
              last_read_message_id = MAX(last_read_message_id, excluded.last_read_message_id)`,
      args: [COMMUNITY_ID, userId, lastReadId],
    });
    return;
  }
  await db.execute({
    sql: `UPDATE community_members SET last_read_message_id = MAX(COALESCE(last_read_message_id, 0), ${CAPPED})
          WHERE community_id = ? AND user_id = ? AND status = 'approved'`,
    args: [lastReadId, COMMUNITY_ID, userId],
  });
}

export async function applyMemberAction(
  userId: string,
  action: CommunityMemberAction,
  adminId: string,
  reason: string | null = null,
): Promise<boolean> {
  await migrate();
  const { from, to } = MEMBER_ACTIONS[action];
  const result = await getClient().execute({
    sql: `UPDATE community_members SET status = ?, decided_at = ?, decided_by = ?, decision_reason = ?
          WHERE community_id = ? AND user_id = ? AND status IN (${from.map(() => '?').join(', ')})`,
    args: [to, new Date().toISOString(), adminId, reason, COMMUNITY_ID, userId, ...from],
  });
  // A new member can read the whole history, but it shouldn't count as unread.
  if (action === 'approve' && result.rowsAffected > 0) await markRead(userId, Number.MAX_SAFE_INTEGER);
  return result.rowsAffected > 0;
}

export async function markSeen(userId: string): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `UPDATE community_members SET last_seen_at = ? WHERE community_id = ? AND user_id = ? AND status = 'approved'`,
    args: [new Date().toISOString(), COMMUNITY_ID, userId],
  });
}

function rowToMember(row: Row): CommunityMemberRecord {
  return {
    userId: row.user_id as string,
    name: (row.name as string | null) ?? 'Pengguna',
    email: (row.email as string | null) ?? '',
    avatarUrl: (row.avatar_url as string | null) ?? null,
    status: row.status as MembershipStatus,
    joinAnswer: row.join_answer as string,
    requestedAt: row.requested_at as string,
    decidedAt: (row.decided_at as string | null) ?? null,
    mutedUntil: (row.muted_until as string | null) ?? null,
  };
}

/** `until` null lifts the mute. Only approved members can be muted. */
export async function setMute(userId: string, until: string | null): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE community_members SET muted_until = ? WHERE community_id = ? AND user_id = ? AND status = 'approved'`,
    args: [until, COMMUNITY_ID, userId],
  });
  return result.rowsAffected > 0;
}

// Admin-only data (email, join answer). Oldest request first so nobody is
// left waiting at the bottom of the queue.
export async function listMembers(): Promise<CommunityMemberRecord[]> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT m.user_id, m.status, m.join_answer, m.requested_at, m.decided_at, m.muted_until, u.name, u.email, u.avatar_url
          FROM community_members m LEFT JOIN users u ON u.id = m.user_id
          WHERE m.community_id = ? ORDER BY m.requested_at ASC`,
    args: [COMMUNITY_ID],
  });
  return result.rows.map(rowToMember);
}

// Member reports about messages, handled by admins.
import { getClient, migrate } from './turso.js';
import { COMMUNITY_ID } from './communityStore.js';
import type { CommunityReport } from '../../src/types/community.js';

/** False when this reporter has already reported this message. */
export async function createReport(messageId: number, reporterId: string, reason: string): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({
    sql: `INSERT OR IGNORE INTO community_reports (community_id, message_id, reporter_id, reason, created_at, body_snapshot)
          VALUES (?, ?, ?, ?, ?, (SELECT body FROM community_messages WHERE id = ?))`,
    args: [COMMUNITY_ID, messageId, reporterId, reason, new Date().toISOString(), messageId],
  });
  return result.rowsAffected > 0;
}

export async function listOpenReports(): Promise<CommunityReport[]> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT r.id, r.reason, r.created_at, r.message_id, reporter.name AS reporter_name,
                 m.body, r.body_snapshot, m.deleted_at, m.user_id AS author_id, author.name AS author_name, author.avatar_url AS author_avatar
          FROM community_reports r
          JOIN community_messages m ON m.id = r.message_id
          LEFT JOIN users reporter ON reporter.id = r.reporter_id
          LEFT JOIN users author ON author.id = m.user_id
          WHERE r.community_id = ? AND r.status = 'open'
          ORDER BY r.created_at ASC`,
    args: [COMMUNITY_ID],
  });
  return result.rows.map((row) => ({
    id: Number(row.id),
    reason: row.reason as string,
    createdAt: row.created_at as string,
    reporterName: (row.reporter_name as string | null) ?? 'Pengguna',
    messageId: Number(row.message_id),
    body: (row.body_snapshot as string | null) ?? (row.body as string),
    editedSinceReport: row.body_snapshot !== null && row.deleted_at === null && row.body_snapshot !== row.body,
    messageDeleted: row.deleted_at !== null,
    authorId: row.author_id as string,
    authorName: (row.author_name as string | null) ?? 'Pengguna',
    authorAvatarUrl: (row.author_avatar as string | null) ?? null,
  }));
}

export async function countOpenReports(): Promise<number> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT COUNT(*) AS count FROM community_reports WHERE community_id = ? AND status = 'open'`,
    args: [COMMUNITY_ID],
  });
  return Number(result.rows[0]?.count ?? 0);
}

export async function readOpenReport(id: number): Promise<{ messageId: number } | null> {
  await migrate();
  const result = await getClient().execute({
    sql: `SELECT message_id FROM community_reports WHERE id = ? AND community_id = ? AND status = 'open'`,
    args: [id, COMMUNITY_ID],
  });
  return result.rows[0] ? { messageId: Number(result.rows[0].message_id) } : null;
}

/** Closes the reports about a user's messages once all of them are hidden. */
export async function closeReportsAbout(authorId: string, adminId: string): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `UPDATE community_reports SET status = 'resolved', resolved_at = ?, resolved_by = ?
          WHERE status = 'open' AND message_id IN (SELECT id FROM community_messages WHERE user_id = ?)`,
    args: [new Date().toISOString(), adminId, authorId],
  });
}

/** Closes one report, or every open report about a message once it is deleted. */
export async function closeReports(
  target: { id: number } | { messageId: number },
  status: 'dismissed' | 'resolved',
  adminId: string
): Promise<void> {
  await migrate();
  const [column, value] = 'id' in target ? ['id', target.id] : ['message_id', target.messageId];
  await getClient().execute({
    sql: `UPDATE community_reports SET status = ?, resolved_at = ?, resolved_by = ? WHERE ${column} = ? AND status = 'open'`,
    args: [status, new Date().toISOString(), adminId, value],
  });
}

/** Drops the kept text of reports closed before `cutoff`. */
export async function purgeReportSnapshots(cutoff: string): Promise<void> {
  await migrate();
  await getClient().execute({
    sql: `UPDATE community_reports SET body_snapshot = NULL
          WHERE status != 'open' AND resolved_at < ? AND body_snapshot IS NOT NULL`,
    args: [cutoff],
  });
}

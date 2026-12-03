// Community messages. Every write bumps communities.last_rev and stamps it on
// the touched rows inside one transaction (libsql batch), which is what makes
// "give me everything after rev N" complete.
import type { InStatement, Row } from '@libsql/client';
import { getClient, migrate } from './turso.js';
import { COMMUNITY_ID } from './communityStore.js';
import { CHANGES_LIMIT, PAGE_SIZE } from '../../src/lib/community.js';
import type {
  CommunityChanges, CommunityLinkPreview, CommunityMessage, CommunityReaction, CommunityTimeline,
} from '../../src/types/community.js';

const THREAD_LIMIT = 500;
const BUMP_REV: InStatement = { sql: 'UPDATE communities SET last_rev = last_rev + 1 WHERE id = ?', args: [COMMUNITY_ID] };
const CURRENT_REV = `(SELECT last_rev FROM communities WHERE id = '${COMMUNITY_ID}')`;

const SELECT = `SELECT m.*, u.name AS author_name, u.avatar_url AS author_avatar, u.roles AS author_roles
  FROM community_messages m LEFT JOIN users u ON u.id = m.user_id
  WHERE m.community_id = ?`;

// The only shape that leaves the server: no email, and a deleted body stays here.
function rowToMessage(row: Row, viewerId: string, reactions: CommunityReaction[] = []): CommunityMessage {
  const mine = row.user_id === viewerId;
  const deleted = row.deleted_at !== null;
  const roles = JSON.parse((row.author_roles as string | null) ?? '[]') as string[];
  return {
    id: Number(row.id),
    clientId: mine ? (row.client_id as string) : null,
    threadRootId: row.thread_root_id === null ? null : Number(row.thread_root_id),
    author: {
      id: row.user_id as string,
      name: (row.author_name as string | null) ?? 'Pengguna',
      avatarUrl: (row.author_avatar as string | null) ?? null,
      isAdmin: roles.includes('admin'),
    },
    body: deleted ? '' : (row.body as string),
    deletedBy: !deleted ? null : row.deleted_by === row.user_id ? 'self' : 'admin',
    linkPreview: !deleted && row.link_preview ? (JSON.parse(row.link_preview as string) as CommunityLinkPreview) : null,
    reactions: deleted ? [] : reactions,
    createdAt: row.created_at as string,
    editedAt: deleted ? null : (row.edited_at as string | null) ?? null,
    replyCount: Number(row.reply_count),
    lastReplyAt: (row.last_reply_at as string | null) ?? null,
    rev: Number(row.rev),
    mine,
  };
}

// Rows to messages, with their reactions fetched in one query. Emoji keep the
// order in which they first appeared on the message.
async function toMessages(rows: Row[], viewerId: string): Promise<CommunityMessage[]> {
  if (!rows.length) return [];
  const result = await getClient().execute({
    sql: `SELECT r.message_id, r.emoji, r.user_id, u.name FROM community_reactions r
          LEFT JOIN users u ON u.id = r.user_id
          WHERE r.message_id IN (${rows.map(() => '?').join(', ')}) ORDER BY r.created_at, r.rowid`,
    args: rows.map((row) => Number(row.id)),
  });
  const byMessage = new Map<number, CommunityReaction[]>();
  for (const r of result.rows) {
    const list = byMessage.get(Number(r.message_id)) ?? [];
    byMessage.set(Number(r.message_id), list);
    let reaction = list.find((x) => x.emoji === r.emoji);
    if (!reaction) list.push((reaction = { emoji: r.emoji as string, count: 0, mine: false, names: [] }));
    reaction.count += 1;
    reaction.mine ||= r.user_id === viewerId;
    reaction.names.push((r.name as string | null) ?? 'Pengguna');
  }
  return rows.map((row) => rowToMessage(row, viewerId, byMessage.get(Number(row.id))));
}

async function currentRev(): Promise<number> {
  const result = await getClient().execute({ sql: 'SELECT last_rev FROM communities WHERE id = ?', args: [COMMUNITY_ID] });
  return Number(result.rows[0]?.last_rev ?? 0);
}

/** Top-level messages, oldest first; `before` pages back through history. */
export async function readTimeline(viewerId: string, before?: number): Promise<CommunityTimeline> {
  await migrate();
  // Rev is read first: a message landing in between is then re-sent by the next poll, never skipped.
  const rev = await currentRev();
  const result = await getClient().execute({
    sql: `${SELECT} AND m.thread_root_id IS NULL ${before ? 'AND m.id < ?' : ''} ORDER BY m.id DESC LIMIT ${PAGE_SIZE + 1}`,
    args: before ? [COMMUNITY_ID, before] : [COMMUNITY_ID],
  });
  const rows = result.rows.slice(0, PAGE_SIZE).reverse();
  return { messages: await toMessages(rows, viewerId), rev, hasMore: result.rows.length > PAGE_SIZE };
}

export async function readChanges(viewerId: string, after: number): Promise<CommunityChanges> {
  await migrate();
  const rev = await currentRev();
  const result = await getClient().execute({
    sql: `${SELECT} AND m.rev > ? ORDER BY m.rev ASC LIMIT ${CHANGES_LIMIT + 1}`,
    args: [COMMUNITY_ID, after],
  });
  if (result.rows.length > CHANGES_LIMIT) return { reset: true };
  return { reset: false, messages: await toMessages(result.rows, viewerId), rev };
}

export async function readMessage(viewerId: string, id: number): Promise<CommunityMessage | null> {
  await migrate();
  const result = await getClient().execute({ sql: `${SELECT} AND m.id = ?`, args: [COMMUNITY_ID, id] });
  return (await toMessages(result.rows, viewerId))[0] ?? null;
}

export async function readThread(viewerId: string, rootId: number): Promise<{ root: CommunityMessage; replies: CommunityMessage[] } | null> {
  const root = await readMessage(viewerId, rootId);
  if (!root || root.threadRootId !== null) return null;
  const result = await getClient().execute({
    // Newest first so the limit drops the oldest, then back to reading order.
    sql: `${SELECT} AND m.thread_root_id = ? ORDER BY m.id DESC LIMIT ${THREAD_LIMIT}`,
    args: [COMMUNITY_ID, rootId],
  });
  return { root, replies: await toMessages([...result.rows].reverse(), viewerId) };
}

/** Idempotent on (user, clientId): a retried send returns the first copy. */
export async function insertMessage(userId: string, clientId: string, body: string, threadRootId: number | null): Promise<CommunityMessage> {
  await migrate();
  const now = new Date().toISOString();
  const statements: InStatement[] = [
    BUMP_REV,
    {
      sql: `INSERT OR IGNORE INTO community_messages (community_id, user_id, client_id, body, thread_root_id, rev, created_at)
            VALUES (?, ?, ?, ?, ?, ${CURRENT_REV}, ?)`,
      args: [COMMUNITY_ID, userId, clientId, body, threadRootId, now],
    },
  ];
  if (threadRootId !== null) {
    // Recounted rather than incremented, so a retry can't inflate it.
    statements.push({
      sql: `UPDATE community_messages SET
              reply_count = (SELECT COUNT(*) FROM community_messages r WHERE r.thread_root_id = ?),
              last_reply_at = (SELECT MAX(created_at) FROM community_messages r WHERE r.thread_root_id = ?),
              rev = ${CURRENT_REV}
            WHERE id = ?`,
      args: [threadRootId, threadRootId, threadRootId],
    });
  }
  const db = getClient();
  await db.batch(statements, 'write');
  const result = await db.execute({ sql: `${SELECT} AND m.user_id = ? AND m.client_id = ?`, args: [COMMUNITY_ID, userId, clientId] });
  return (await toMessages(result.rows, userId))[0];
}

/** Adds or removes one reaction. Setting the same state twice changes nothing. */
export async function setReaction(messageId: number, userId: string, emoji: string, on: boolean): Promise<void> {
  await migrate();
  await getClient().batch(
    [
      BUMP_REV,
      on
        ? {
            sql: 'INSERT OR IGNORE INTO community_reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)',
            args: [messageId, userId, emoji, new Date().toISOString()],
          }
        : { sql: 'DELETE FROM community_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?', args: [messageId, userId, emoji] },
      // The message carries the new rev, so polls pick the change up.
      { sql: `UPDATE community_messages SET rev = ${CURRENT_REV} WHERE id = ?`, args: [messageId] },
    ],
    'write'
  );
}

/** `dropPreview` when the link changed, so a new preview can be fetched. */
export async function editMessage(id: number, body: string, dropPreview: boolean): Promise<void> {
  await migrate();
  await getClient().batch(
    [
      BUMP_REV,
      {
        sql: `UPDATE community_messages SET body = ?, edited_at = ?,
                link_preview = CASE WHEN ? THEN NULL ELSE link_preview END, rev = ${CURRENT_REV}
              WHERE id = ? AND deleted_at IS NULL`,
        args: [body, new Date().toISOString(), dropPreview ? 1 : 0, id],
      },
    ],
    'write'
  );
}

/** Stored once; never on a deleted message, or one edited while the page was fetched. */
export async function saveLinkPreview(id: number, preview: CommunityLinkPreview, body: string): Promise<void> {
  await migrate();
  await getClient().batch(
    [
      BUMP_REV,
      {
        sql: `UPDATE community_messages SET link_preview = ?, rev = ${CURRENT_REV}
              WHERE id = ? AND deleted_at IS NULL AND link_preview IS NULL AND body = ?`,
        args: [JSON.stringify(preview), id, body],
      },
    ],
    'write'
  );
}

/** The one pinned message, or null (also once it has been deleted). */
export async function readPinned(viewerId: string): Promise<CommunityMessage | null> {
  await migrate();
  const result = await getClient().execute({
    sql: `${SELECT} AND m.deleted_at IS NULL AND m.id = (SELECT pinned_message_id FROM communities WHERE id = ?)`,
    args: [COMMUNITY_ID, COMMUNITY_ID],
  });
  return (await toMessages(result.rows, viewerId))[0] ?? null;
}

/** Pinning replaces the previous pin; null unpins. */
export async function setPinned(messageId: number | null): Promise<void> {
  await migrate();
  await getClient().execute({ sql: 'UPDATE communities SET pinned_message_id = ? WHERE id = ?', args: [messageId, COMMUNITY_ID] });
}

/** Hides everything a user has sent (offered when banning). */
export async function softDeleteAllFrom(userId: string, byUserId: string): Promise<void> {
  await migrate();
  await getClient().batch(
    [
      BUMP_REV,
      {
        sql: `UPDATE community_messages SET deleted_at = ?, deleted_by = ?, link_preview = NULL, rev = ${CURRENT_REV}
              WHERE community_id = ? AND user_id = ? AND deleted_at IS NULL`,
        args: [new Date().toISOString(), byUserId, COMMUNITY_ID, userId],
      },
    ],
    'write'
  );
}

/**
 * Erases the text of messages deleted before `cutoff`, except while a report
 * about them is still open. No rev bump: members never saw the text.
 */
export async function purgeDeletedBodies(cutoff: string): Promise<number> {
  await migrate();
  const result = await getClient().execute({
    sql: `UPDATE community_messages SET body = ''
          WHERE deleted_at IS NOT NULL AND deleted_at < ? AND body != ''
            AND id NOT IN (SELECT message_id FROM community_reports WHERE status = 'open')`,
    args: [cutoff],
  });
  return result.rowsAffected;
}

/** Hides the message; the text stays in the database for moderation. */
export async function softDeleteMessage(id: number, byUserId: string): Promise<void> {
  await migrate();
  await getClient().batch(
    [
      BUMP_REV,
      {
        sql: `UPDATE community_messages SET deleted_at = ?, deleted_by = ?, link_preview = NULL, rev = ${CURRENT_REV}
              WHERE id = ? AND deleted_at IS NULL`,
        args: [new Date().toISOString(), byUserId, id],
      },
    ],
    'write'
  );
}

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession, resolveSession, type SessionPayload } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { handleMessages } from './community-messages.js';
import { handlePurge, handleReports } from './community-moderation.js';
import { softDeleteAllFrom } from '../_lib/communityMessageStore.js';
import { closeReportsAbout, countOpenReports } from '../_lib/communityReportStore.js';
import { publishCommunityChange } from '../_lib/communityRealtime.js';
import { notifyAdmin } from '../_lib/telegram.js';
import {
  applyMemberAction,
  cancelRequest,
  countByStatus,
  countParticipants,
  leaveCommunity,
  listMembers,
  listRecentMembers,
  markRead,
  markSeen,
  readUnreadCount,
  readMembership,
  readVisibility,
  saveJoinRequest,
  setMute,
  writeVisibility,
} from '../_lib/communityStore.js';
import {
  COMMUNITY_NAME, MUTE_HOURS, REJECT_REASON_MAX, canRequestAt, canRequestJoin, isMemberAction, isMuted, validateJoinAnswer,
} from '../../src/lib/community.js';
import type { CommunityInfo } from '../../src/types/community.js';

// Routes:
//   GET    /api/community          → CommunityInfo (session)
//   PATCH  /api/community          { visibility } (admin)
//   POST   /api/community/join     { answer, acceptGuidelines } (session)
//   DELETE /api/community/join     cancel a pending request (session)
//   POST   /api/community/leave    (member)
//   POST   /api/community/read     { lastReadId? } mark as seen/read (member)
//   *      /api/community/messages see community-messages.ts
//   GET    /api/community/members  (admin)
//   PATCH  /api/community/members  { userId, action, hours?, deleteMessages?, reason? } (admin)
//   *      /api/community/reports, /cron/purge  see community-moderation.ts

const JOIN_RATE_LIMIT = { maxAttempts: 3, windowMs: 24 * 60 * 60 * 1000 };
const ADMIN_URL = 'https://www.mentorqa.com/dashboard/community-admin';

// Membership is read from the database on every request, never from the
// session token (it lives 24h, so a ban would not apply until it expired).
async function buildInfo(session: SessionPayload): Promise<CommunityInfo> {
  const isAdmin = session.roles.includes('admin');
  const visibility = await readVisibility();
  if (!isAdmin && visibility !== 'public') return { visible: false };

  const member = isAdmin ? null : await readMembership(session.userId);
  const status = isAdmin ? 'approved' : member?.status ?? null;
  return {
    visible: true,
    name: COMMUNITY_NAME,
    status,
    isAdmin,
    canRequestAt: canRequestAt(member),
    joinedAt: status === 'approved' ? member?.decidedAt ?? null : null,
    seen: isAdmin || !!member?.lastSeenAt,
    memberCount: status === 'approved' ? await countParticipants() : null,
    recentMembers: status === 'approved' ? await listRecentMembers() : [],
    unreadCount: status === 'approved' ? await readUnreadCount(session.userId, isAdmin) : 0,
    pendingCount: isAdmin ? await countByStatus('pending') : null,
    reportCount: isAdmin ? await countOpenReports() : null,
    mutedUntil: status === 'approved' && isMuted(member?.mutedUntil) ? member!.mutedUntil : null,
    rejectionReason: status === 'rejected' ? member?.decisionReason ?? null : null,
    visibility: isAdmin ? visibility : null,
  };
}

async function sendInfo(res: VercelResponse, session: SessionPayload) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(await buildInfo(session));
}

// Session for a member-facing write: while the community is admin-only, other
// accounts get the same 404 as a route that doesn't exist.
export async function resolveVisibleSession(req: VercelRequest, res: VercelResponse): Promise<SessionPayload | null> {
  const session = await resolveSession(req, res);
  if (!session) return null;
  if (!session.roles.includes('admin') && (await readVisibility()) !== 'public') {
    res.status(404).json({ error: 'not_found' });
    return null;
  }
  return session;
}

function bodyOf(req: VercelRequest): Record<string, unknown> {
  return typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
}

const stale = (res: VercelResponse) =>
  res.status(409).json({ error: 'status_changed', message: 'Status sudah berubah. Muat ulang halaman.' });

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function handleRoot(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const session = await resolveSession(req, res);
    if (!session) return;
    return sendInfo(res, session);
  }
  if (req.method === 'PATCH') {
    const session = await resolveAdminSession(req, res);
    if (!session) return;
    const { visibility } = bodyOf(req);
    if (visibility !== 'admin' && visibility !== 'public') return res.status(400).json({ error: 'invalid_visibility' });
    await writeVisibility(visibility);
    return sendInfo(res, session);
  }
  return methodNotAllowed(res, 'GET, PATCH');
}

async function handleJoin(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'DELETE') return methodNotAllowed(res, 'POST, DELETE');
  const session = await resolveVisibleSession(req, res);
  if (!session) return;

  if (req.method === 'DELETE') {
    if (!(await cancelRequest(session.userId))) return stale(res);
    return sendInfo(res, session);
  }

  if (session.roles.includes('admin')) return stale(res);
  const body = bodyOf(req);
  if (body.acceptGuidelines !== true) {
    return res.status(400).json({ error: 'guidelines_not_accepted', message: 'Setujui guidelines dulu untuk melanjutkan.' });
  }
  const parsed = validateJoinAnswer(body.answer);
  if (!parsed.ok) return res.status(400).json({ error: 'invalid_answer', message: parsed.message });

  const member = await readMembership(session.userId);
  if (!canRequestJoin(member)) return stale(res);
  const allowed = await checkRateLimit(`community-join:${session.userId}`, JOIN_RATE_LIMIT.maxAttempts, JOIN_RATE_LIMIT.windowMs);
  if (!allowed) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak permintaan. Coba lagi besok.' });
  }
  if (!(await saveJoinRequest(session.userId, parsed.answer, member?.status ?? null))) return stale(res);
  await notifyAdmin(`Ada request join baru di ${COMMUNITY_NAME}.\n${ADMIN_URL}`);
  return sendInfo(res, session);
}

async function handleLeave(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const session = await resolveVisibleSession(req, res);
  if (!session) return;
  if (!(await leaveCommunity(session.userId))) return stale(res);
  return sendInfo(res, session);
}

async function handleRead(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const session = await resolveVisibleSession(req, res);
  if (!session) return;
  await markSeen(session.userId);
  const { lastReadId } = bodyOf(req);
  if (typeof lastReadId === 'number' && Number.isInteger(lastReadId) && lastReadId > 0) {
    await markRead(session.userId, lastReadId, session.roles.includes('admin'));
  }
  return sendInfo(res, session);
}

async function handleMembers(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'PATCH') return methodNotAllowed(res, 'GET, PATCH');
  const session = await resolveAdminSession(req, res);
  if (!session) return;

  if (req.method === 'PATCH') {
    const { userId, action, hours, deleteMessages, reason } = bodyOf(req);
    if (typeof userId !== 'string') return res.status(400).json({ error: 'invalid_action' });
    // Mute and unmute leave the membership status alone.
    if (action === 'mute') {
      if (!MUTE_HOURS.some((h) => h === hours)) return res.status(400).json({ error: 'invalid_duration' });
      if (!(await setMute(userId, new Date(Date.now() + (hours as number) * 3_600_000).toISOString()))) return stale(res);
    } else if (action === 'unmute') {
      if (!(await setMute(userId, null))) return stale(res);
    } else {
      if (!isMemberAction(action)) return res.status(400).json({ error: 'invalid_action' });
      const note = action === 'reject' && typeof reason === 'string' ? reason.trim() : '';
      if (note.length > REJECT_REASON_MAX) {
        return res.status(400).json({ error: 'invalid_reason', message: `Alasan maksimal ${REJECT_REASON_MAX} karakter.` });
      }
      if (!(await applyMemberAction(userId, action, session.userId, note || null))) return stale(res);
      if (action === 'ban' && deleteMessages === true) {
        await softDeleteAllFrom(userId, session.userId);
        await closeReportsAbout(userId, session.userId);
        await publishCommunityChange();
      }
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ members: await listMembers() });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, ...rest] = path;

  if (first === 'messages') return handleMessages(req, res, rest);
  if (first === 'cron' && rest.length === 1 && rest[0] === 'purge') return handlePurge(req, res);

  if (rest.length === 0) {
    if (!first) return handleRoot(req, res);
    if (first === 'join') return handleJoin(req, res);
    if (first === 'leave') return handleLeave(req, res);
    if (first === 'read') return handleRead(req, res);
    if (first === 'members') return handleMembers(req, res);
    if (first === 'reports') return handleReports(req, res);
  }
  return res.status(404).json({ error: 'not_found' });
}

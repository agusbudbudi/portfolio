import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { SessionPayload } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { readMembership, readReadState } from '../_lib/communityStore.js';
import {
  editMessage,
  insertMessage,
  readChanges,
  readMessage,
  readPinned,
  readThread,
  readTimeline,
  saveLinkPreview,
  setPinned,
  setReaction,
  softDeleteMessage,
} from '../_lib/communityMessageStore.js';
import { publishCommunityChange } from '../_lib/communityRealtime.js';
import { closeReports, createReport } from '../_lib/communityReportStore.js';
import { notifyAdmin } from '../_lib/telegram.js';
import { fetchPageMetadata } from '../_lib/linkMetadata.js';
import { firstLink } from '../../src/lib/messageFormat.js';
import { COMMUNITY_NAME, MESSAGE_MAX, REACTIONS, REPORT_REASON_MAX, canUnsend, isMuted } from '../../src/lib/community.js';
import { resolveVisibleSession } from './community.js';

// Routes (members and admins only):
//   GET    /api/community/messages[?before=id | ?after=rev]
//   POST   /api/community/messages              { body, clientId, threadRootId? }
//   GET    /api/community/messages/:id/thread
//   PATCH  /api/community/messages/:id          { body } edit own, 24h
//   DELETE /api/community/messages/:id          unsend (own, 24h) or admin delete
//   POST   /api/community/messages/:id/preview  fetch the first link's preview (own)
//   POST   /api/community/messages/:id/report   { reason }
//   POST   /api/community/messages/:id/pin      (admin; DELETE unpins)
//   POST   /api/community/messages/:id/reaction { emoji, on }

const SEND_RATE_LIMIT = { maxAttempts: 20, windowMs: 60 * 1000 };
const EDIT_RATE_LIMIT = { maxAttempts: 20, windowMs: 60 * 1000 };
const PREVIEW_RATE_LIMIT = { maxAttempts: 30, windowMs: 60 * 60 * 1000 };
const REACTION_RATE_LIMIT = { maxAttempts: 60, windowMs: 60 * 1000 };
const REPORT_RATE_LIMIT = { maxAttempts: 10, windowMs: 60 * 60 * 1000 };
const ADMIN_URL = 'https://www.mentorqa.com/dashboard/community-admin';

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

type MemberSession = SessionPayload & { mutedUntil: string | null };

// Checked against the database on every request, so removal and mute apply at once.
async function resolveMember(req: VercelRequest, res: VercelResponse): Promise<MemberSession | null> {
  const session = await resolveVisibleSession(req, res);
  if (!session) return null;
  if (session.roles.includes('admin')) return { ...session, mutedUntil: null };
  const member = await readMembership(session.userId);
  if (member?.status !== 'approved') {
    res.status(403).json({ error: 'not_member', message: 'Kamu bukan member community ini.' });
    return null;
  }
  return { ...session, mutedUntil: isMuted(member.mutedUntil) ? member.mutedUntil : null };
}

const toId = (value: unknown): number | null => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
};

// Every poll carries the mute state, so the composer follows it.
async function handleList(req: VercelRequest, res: VercelResponse, session: MemberSession) {
  const { mutedUntil } = session;
  if (req.query.after !== undefined) {
    const after = toId(req.query.after);
    if (after === null) return res.status(400).json({ error: 'invalid_cursor' });
    const changes = await readChanges(session.userId, after);
    return res.status(200).json({ ...changes, mutedUntil, pinned: await readPinned(session.userId) });
  }
  const before = req.query.before === undefined ? undefined : toId(req.query.before);
  if (before === null) return res.status(400).json({ error: 'invalid_cursor' });
  const [page, pinned, readState] = await Promise.all([
    readTimeline(session.userId, before),
    readPinned(session.userId),
    readReadState(session.userId, session.roles.includes('admin')),
  ]);
  return res.status(200).json({ ...page, ...readState, mutedUntil, pinned });
}

/** The trimmed message text, or null after answering why it won't do. */
function readText(res: VercelResponse, value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) res.status(400).json({ error: 'empty_message', message: 'Pesan masih kosong.' });
  else if (text.length > MESSAGE_MAX) res.status(400).json({ error: 'message_too_long', message: `Maksimal ${MESSAGE_MAX} karakter.` });
  else return text;
  return null;
}

async function handleSend(req: VercelRequest, res: VercelResponse, session: MemberSession) {
  if (session.mutedUntil) {
    return res.status(403).json({ error: 'muted', message: 'Kamu sedang di-mute dan belum bisa mengirim pesan.' });
  }
  const input = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const text = readText(res, input.body);
  if (text === null) return;
  const { clientId } = input;
  if (typeof clientId !== 'string' || !/^[\w-]{8,64}$/.test(clientId)) return res.status(400).json({ error: 'invalid_client_id' });

  let threadRootId: number | null = null;
  if (input.threadRootId !== undefined && input.threadRootId !== null) {
    const id = toId(input.threadRootId);
    const root = id === null ? null : await readMessage(session.userId, id);
    // One level only: a reply can't be the root of another thread.
    if (!root || root.threadRootId !== null) return res.status(400).json({ error: 'invalid_thread' });
    threadRootId = root.id;
  }

  const allowed = await checkRateLimit(`community-message:${session.userId}`, SEND_RATE_LIMIT.maxAttempts, SEND_RATE_LIMIT.windowMs);
  if (!allowed) return res.status(429).json({ error: 'rate_limited', message: 'Terlalu cepat. Coba lagi sebentar lagi.' });

  const message = await insertMessage(session.userId, clientId, text, threadRootId);
  await publishCommunityChange();
  return res.status(200).json({ message });
}

// Own messages only, in the same window as unsend. Nobody rewrites another's words.
async function handleEdit(req: VercelRequest, res: VercelResponse, session: MemberSession, id: number) {
  if (session.mutedUntil) return res.status(403).json({ error: 'muted', message: 'Kamu sedang di-mute.' });
  const message = await readMessage(session.userId, id);
  if (!message || message.deletedBy) return res.status(404).json({ error: 'not_found', message: 'Pesan sudah tidak ada.' });
  if (!message.mine) return res.status(403).json({ error: 'forbidden' });
  if (!canUnsend(message.createdAt)) {
    return res.status(403).json({ error: 'edit_expired', message: 'Pesan hanya bisa diedit dalam 24 jam.' });
  }
  const input = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const text = readText(res, input.body);
  if (text === null) return;
  if (text === message.body) return res.status(200).json({ message });

  const allowed = await checkRateLimit(`community-edit:${session.userId}`, EDIT_RATE_LIMIT.maxAttempts, EDIT_RATE_LIMIT.windowMs);
  if (!allowed) return res.status(429).json({ error: 'rate_limited', message: 'Terlalu cepat. Coba lagi sebentar lagi.' });
  await editMessage(id, text, firstLink(text) !== firstLink(message.body));
  await publishCommunityChange();
  return res.status(200).json({ message: await readMessage(session.userId, id) });
}

async function handleDelete(res: VercelResponse, session: SessionPayload, id: number) {
  const message = await readMessage(session.userId, id);
  if (!message) return res.status(404).json({ error: 'not_found' });
  const isAdmin = session.roles.includes('admin');
  if (!message.mine && !isAdmin) return res.status(403).json({ error: 'forbidden' });
  if (!isAdmin && !canUnsend(message.createdAt)) {
    return res.status(403).json({ error: 'unsend_expired', message: 'Pesan hanya bisa di-unsend dalam 24 jam.' });
  }
  await softDeleteMessage(id, session.userId);
  // Moderating from the chat handles the report too. An author's own unsend
  // leaves it open, so the text is kept for the admin to look at.
  if (!message.mine) await closeReports({ messageId: id }, 'resolved', session.userId);
  await publishCommunityChange();
  return res.status(200).json({ message: await readMessage(session.userId, id) });
}

// A separate request after sending, so a slow page never delays the message.
// Failure is silent: the link simply stays a plain link.
async function handlePreview(res: VercelResponse, session: SessionPayload, id: number) {
  const message = await readMessage(session.userId, id);
  if (!message) return res.status(404).json({ error: 'not_found' });
  if (!message.mine) return res.status(403).json({ error: 'forbidden' });
  const url = message.deletedBy ? null : firstLink(message.body);
  if (!url || message.linkPreview) return res.status(200).json({ message });

  const allowed = await checkRateLimit(`community-preview:${session.userId}`, PREVIEW_RATE_LIMIT.maxAttempts, PREVIEW_RATE_LIMIT.windowMs);
  if (!allowed) return res.status(200).json({ message });
  try {
    const meta = await fetchPageMetadata(url);
    if (meta.title) {
      await saveLinkPreview(id, {
        url,
        title: clip(meta.title, 200),
        description: meta.description ? clip(meta.description, 300) : null,
        thumbnail: meta.thumbnail?.startsWith('https://') && meta.thumbnail.length <= 2000 ? meta.thumbnail : null,
        source: clip(meta.source, 80),
      }, message.body);
      await publishCommunityChange();
    }
  } catch {
    // Unreachable, blocked or not a web page.
  }
  return res.status(200).json({ message: await readMessage(session.userId, id) });
}

async function handleReport(req: VercelRequest, res: VercelResponse, session: SessionPayload, id: number) {
  const message = await readMessage(session.userId, id);
  if (!message || message.deletedBy) return res.status(404).json({ error: 'not_found', message: 'Pesan sudah tidak ada.' });
  if (message.mine) return res.status(400).json({ error: 'own_message' });
  const input = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (!reason || reason.length > REPORT_REASON_MAX) {
    return res.status(400).json({ error: 'invalid_reason', message: `Isi alasan, maksimal ${REPORT_REASON_MAX} karakter.` });
  }
  const allowed = await checkRateLimit(`community-report:${session.userId}`, REPORT_RATE_LIMIT.maxAttempts, REPORT_RATE_LIMIT.windowMs);
  if (!allowed) return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak report. Coba lagi nanti.' });
  // A repeat report is accepted quietly and doesn't ping the admin again.
  if (await createReport(id, session.userId, reason)) {
    await notifyAdmin(`Ada report pesan baru di ${COMMUNITY_NAME}.\n${ADMIN_URL}`);
  }
  return res.status(200).json({ ok: true });
}

// One pin at a time, top-level messages only.
async function handlePin(res: VercelResponse, session: SessionPayload, id: number, pin: boolean) {
  if (!session.roles.includes('admin')) return res.status(403).json({ error: 'forbidden' });
  if (pin) {
    const message = await readMessage(session.userId, id);
    if (!message || message.deletedBy || message.threadRootId !== null) {
      return res.status(400).json({ error: 'cannot_pin', message: 'Pesan ini tidak bisa di-pin.' });
    }
    await setPinned(id);
  } else if ((await readPinned(session.userId))?.id === id) {
    await setPinned(null);
  }
  await publishCommunityChange();
  return res.status(200).json({ pinned: await readPinned(session.userId) });
}

// Reacting counts as posting, so a muted member can't.
async function handleReaction(req: VercelRequest, res: VercelResponse, session: MemberSession, id: number) {
  if (session.mutedUntil) return res.status(403).json({ error: 'muted', message: 'Kamu sedang di-mute.' });
  const input = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
  const { emoji, on } = input;
  if (typeof emoji !== 'string' || !REACTIONS.some((r) => r === emoji) || typeof on !== 'boolean') {
    return res.status(400).json({ error: 'invalid_reaction' });
  }
  const message = await readMessage(session.userId, id);
  if (!message || message.deletedBy) return res.status(404).json({ error: 'not_found', message: 'Pesan sudah tidak ada.' });
  const allowed = await checkRateLimit(`community-reaction:${session.userId}`, REACTION_RATE_LIMIT.maxAttempts, REACTION_RATE_LIMIT.windowMs);
  if (!allowed) return res.status(429).json({ error: 'rate_limited', message: 'Terlalu cepat. Coba lagi sebentar lagi.' });
  await setReaction(id, session.userId, emoji, on);
  await publishCommunityChange();
  return res.status(200).json({ message: await readMessage(session.userId, id) });
}

export async function handleMessages(req: VercelRequest, res: VercelResponse, path: string[]) {
  const [rawId, sub, ...extra] = path;
  const method = req.method ?? 'GET';
  const allowed = rawId === undefined ? ['GET', 'POST']
    : sub === 'thread' ? ['GET']
    : sub === 'preview' || sub === 'report' || sub === 'reaction' ? ['POST']
    : sub === 'pin' ? ['POST', 'DELETE']
    : sub === undefined ? ['PATCH', 'DELETE']
    : null;
  if (!allowed || extra.length > 0) return res.status(404).json({ error: 'not_found' });
  if (!allowed.includes(method)) {
    res.setHeader('Allow', allowed.join(', '));
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const session = await resolveMember(req, res);
  if (!session) return;
  res.setHeader('Cache-Control', 'no-store');

  if (rawId === undefined) return method === 'POST' ? handleSend(req, res, session) : handleList(req, res, session);
  const id = toId(rawId);
  if (id === null) return res.status(404).json({ error: 'not_found' });
  if (sub === 'thread') {
    const thread = await readThread(session.userId, id);
    return thread ? res.status(200).json(thread) : res.status(404).json({ error: 'not_found' });
  }
  if (sub === 'preview') return handlePreview(res, session, id);
  if (sub === 'report') return handleReport(req, res, session, id);
  if (sub === 'reaction') return handleReaction(req, res, session, id);
  if (sub === 'pin') return handlePin(res, session, id, method === 'POST');
  return method === 'PATCH' ? handleEdit(req, res, session, id) : handleDelete(res, session, id);
}

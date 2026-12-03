// Membership rules shared by the API and the UI, so both agree on what a user
// may do next. Keep this free of React and Node imports.
import type { CommunityMemberAction, MembershipStatus } from '../types/community';

export const COMMUNITY_NAME = 'Mentor.QA Community';

/** Bump when the guidelines text changes; stored with each member's consent. */
export const GUIDELINES_VERSION = 1;
export const GUIDELINES_INTRO =
  'Setiap permintaan bergabung dikurasi oleh admin Mentor.QA untuk menjaga diskusi tetap nyaman, relevan, dan bebas spam.';
export const GUIDELINES_RULES = [
  'Saling menghargai',
  'Bahas hal seputar QA dan karier',
  'Tidak promosi tanpa izin',
  'Tidak membagikan data pribadi atau rahasia perusahaan',
];
export const GUIDELINES_NOTE =
  'Member bisa melihat seluruh riwayat chat, termasuk pesan sebelum mereka bergabung. Pesan yang di-unsend disembunyikan dari member dan disimpan 30 hari untuk keperluan moderasi. Kamu bisa meminta admin menghapus datamu. Admin dapat menghapus pesan atau mengeluarkan member yang melanggar.';

export const JOIN_ANSWER_MIN = 10;
export const JOIN_ANSWER_MAX = 300;
export const REREQUEST_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export const MESSAGE_MAX = 2000;
export const UNSEND_WINDOW_MS = 24 * 60 * 60 * 1000;
export const PAGE_SIZE = 50;
export const CHANGES_LIMIT = 200;

export function canUnsend(createdAt: string, now = Date.now()): boolean {
  return now - new Date(createdAt).getTime() < UNSEND_WINDOW_MS;
}

/** The reactions on offer. Anything else is refused by the server. */
export const REACTIONS = ['👍', '❤️', '😂', '🎉', '🙏', '👀'] as const;

export const PURGE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
export const REPORT_REASON_MAX = 300;
export const REJECT_REASON_MAX = 300;
export const MUTE_HOURS = [1, 24, 168] as const;
export const MUTE_LABELS: Record<(typeof MUTE_HOURS)[number], string> = { 1: '1 jam', 24: '24 jam', 168: '7 hari' };

export function isMuted(mutedUntil: string | null | undefined, now = Date.now()): boolean {
  return !!mutedUntil && new Date(mutedUntil).getTime() > now;
}

export interface MembershipState {
  status: MembershipStatus;
  decidedAt: string | null;
}

/** ISO time a rejected/removed user may request again, or null when there is no wait. */
export function canRequestAt(member: MembershipState | null): string | null {
  if (!member || !member.decidedAt) return null;
  if (member.status !== 'rejected' && member.status !== 'removed') return null;
  return new Date(new Date(member.decidedAt).getTime() + REREQUEST_COOLDOWN_MS).toISOString();
}

export function canRequestJoin(member: MembershipState | null, now = Date.now()): boolean {
  if (!member || member.status === 'left') return true;
  if (member.status !== 'rejected' && member.status !== 'removed') return false;
  const at = canRequestAt(member);
  return !at || now >= new Date(at).getTime();
}

// Admin actions: which statuses each one applies to, and where it lands.
export const MEMBER_ACTIONS: Record<CommunityMemberAction, { from: MembershipStatus[]; to: MembershipStatus }> = {
  approve: { from: ['pending'], to: 'approved' },
  reject: { from: ['pending'], to: 'rejected' },
  remove: { from: ['approved'], to: 'removed' },
  // Also from the request queue, so a spam applicant can't keep coming back.
  ban: { from: ['pending', 'approved', 'rejected', 'left', 'removed'], to: 'banned' },
  // Back to 'left': the user may send a new request right away.
  unban: { from: ['banned'], to: 'left' },
};

export function isMemberAction(value: unknown): value is CommunityMemberAction {
  return typeof value === 'string' && Object.hasOwn(MEMBER_ACTIONS, value);
}

export function validateJoinAnswer(value: unknown): { ok: true; answer: string } | { ok: false; message: string } {
  const answer = typeof value === 'string' ? value.trim() : '';
  if (answer.length < JOIN_ANSWER_MIN) return { ok: false, message: `Isi minimal ${JOIN_ANSWER_MIN} karakter.` };
  if (answer.length > JOIN_ANSWER_MAX) return { ok: false, message: `Maksimal ${JOIN_ANSWER_MAX} karakter.` };
  return { ok: true, answer };
}

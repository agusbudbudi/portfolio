// Pure helpers for the chat UI.
import type { CommunityMessage } from '../types/community';

export type MessageMap = ReadonlyMap<number, CommunityMessage>;

/** Merges by id, keeping the newest revision. Returns the same map when nothing changed. */
export function mergeMessages(map: MessageMap, incoming: CommunityMessage[]): MessageMap {
  let next: Map<number, CommunityMessage> | null = null;
  for (const message of incoming) {
    const current = (next ?? map).get(message.id);
    if (current && current.rev >= message.rev) continue;
    next ??= new Map(map);
    next.set(message.id, message);
  }
  return next ?? map;
}

/**
 * True when a message follows one from the same author within the same clock
 * minute, so it can drop the avatar and name. `previous` is the message shown
 * directly above it, with no separator in between.
 */
export function isContinuation(previous: CommunityMessage | undefined, message: CommunityMessage): boolean {
  if (!previous || previous.author.id !== message.author.id) return false;
  return Math.floor(Date.parse(previous.createdAt) / 60_000) === Math.floor(Date.parse(message.createdAt) / 60_000);
}

/** Top-level messages from `floorId` up (older ones stay hidden until paged in). */
export function timelineOf(map: MessageMap, floorId: number): CommunityMessage[] {
  return [...map.values()].filter((m) => m.threadRootId === null && m.id >= floorId).sort((a, b) => a.id - b.id);
}

export function repliesOf(map: MessageMap, rootId: number): CommunityMessage[] {
  return [...map.values()].filter((m) => m.threadRootId === rootId).sort((a, b) => a.id - b.id);
}

export function dayLabel(iso: string, now: Date, format: (date: Date) => string): string {
  const date = new Date(iso);
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return 'Hari ini';
  if (days === 1) return 'Kemarin';
  return format(date);
}

export const draftKey = (userId: string, threadRootId: number | null) => `community-draft:${userId}:${threadRootId ?? 'main'}`;

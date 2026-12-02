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

export interface TextPart {
  text: string;
  href?: string;
}

export const draftKey = (userId: string, threadRootId: number | null) => `community-draft:${userId}:${threadRootId ?? 'main'}`;

/** The link a preview is made for. */
export function firstLink(body: string): string | null {
  return linkParts(body).find((part) => part.href)?.href ?? null;
}

// Punctuation right after a URL belongs to the sentence. A closing bracket does
// too, unless it pairs with one inside the URL (e.g. a Wikipedia title).
function trimUrl(raw: string): string {
  const count = (text: string, char: string) => text.split(char).length - 1;
  let url = raw;
  for (;;) {
    const last = url.slice(-1);
    const open = last === ')' ? '(' : last === ']' ? '[' : null;
    if ('.,!?;:'.includes(last) || (open && count(url, last) > count(url, open))) url = url.slice(0, -1);
    else return url;
  }
}

/** Splits plain text into text and http(s) link parts. Nothing is ever treated as HTML. */
export function linkParts(body: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of body.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    const url = trimUrl(match[0]);
    if (match.index > last) parts.push({ text: body.slice(last, match.index) });
    parts.push({ text: url, href: url });
    last = match.index + url.length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  return parts;
}

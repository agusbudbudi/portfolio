import { describe, expect, it } from 'vitest';
import { dayLabel, isContinuation, linkParts, mergeMessages, repliesOf, timelineOf } from './communityChat';
import type { CommunityMessage } from '../types/community';

const msg = (id: number, rev: number, extra: Partial<CommunityMessage> = {}): CommunityMessage => ({
  id, rev, clientId: null, threadRootId: null, body: `m${id}`, deletedBy: null, linkPreview: null, reactions: [], createdAt: '2026-12-02T09:00:00Z',
  replyCount: 0, lastReplyAt: null, mine: false, author: { id: '1', name: 'A', avatarUrl: null, isAdmin: false }, ...extra,
});

describe('mergeMessages', () => {
  it('keeps the newest revision and ignores stale copies', () => {
    const map = mergeMessages(new Map(), [msg(1, 5)]);
    expect(mergeMessages(map, [msg(1, 4, { body: 'lama' })])).toBe(map);
    expect(mergeMessages(map, [msg(1, 6, { body: '', deletedBy: 'self' })]).get(1)?.deletedBy).toBe('self');
  });

  it('separates the timeline from thread replies, and respects the history floor', () => {
    const map = mergeMessages(new Map(), [msg(3, 1), msg(1, 2), msg(2, 3, { threadRootId: 1 })]);
    expect(timelineOf(map, 0).map((m) => m.id)).toEqual([1, 3]);
    expect(timelineOf(map, 3).map((m) => m.id)).toEqual([3]);
    expect(repliesOf(map, 1).map((m) => m.id)).toEqual([2]);
  });
});

describe('isContinuation', () => {
  const at = (id: number, time: string, author = '1') =>
    msg(id, 1, { createdAt: `2026-12-02T${time}Z`, author: { id: author, name: 'A', avatarUrl: null, isAdmin: false } });

  it('groups the same author within the same minute only', () => {
    expect(isContinuation(at(1, '09:00:01'), at(2, '09:00:59'))).toBe(true);
    expect(isContinuation(at(1, '09:00:59'), at(2, '09:01:00'))).toBe(false);
    expect(isContinuation(at(1, '09:00:01'), at(2, '09:00:02', '2'))).toBe(false);
    expect(isContinuation(undefined, at(1, '09:00:00'))).toBe(false);
  });
});

describe('linkParts', () => {
  it('links http(s) only and leaves trailing punctuation out', () => {
    expect(linkParts('cek https://example.com/a?b=1. ya')).toEqual([
      { text: 'cek ' }, { text: 'https://example.com/a?b=1', href: 'https://example.com/a?b=1' }, { text: '. ya' },
    ]);
    expect(linkParts('javascript:alert(1) <b>x</b>')).toEqual([{ text: 'javascript:alert(1) <b>x</b>' }]);
  });

  it('keeps a closing bracket that pairs with one inside the URL', () => {
    const wiki = 'https://en.wikipedia.org/wiki/Test_(assessment)';
    expect(linkParts(`(lihat ${wiki}).`)[1]).toEqual({ text: wiki, href: wiki });
    expect(linkParts('(https://example.com/a)')[1]).toEqual({ text: 'https://example.com/a', href: 'https://example.com/a' });
  });
});

describe('dayLabel', () => {
  it('names today and yesterday', () => {
    const now = new Date(2026, 11, 2, 10);
    expect(dayLabel(new Date(2026, 11, 2, 1).toISOString(), now, () => 'x')).toBe('Hari ini');
    expect(dayLabel(new Date(2026, 11, 1, 23).toISOString(), now, () => 'x')).toBe('Kemarin');
    expect(dayLabel(new Date(2026, 10, 20).toISOString(), now, () => 'x')).toBe('x');
  });
});

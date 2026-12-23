import { describe, expect, it } from 'vitest';
import type { PortfolioReview, PortfolioReviewStatus } from '../../../types/portfolioReview';
import { answerKeyReviewUrl, hasPaidReview, pendingReview, resolveAnswerKey } from './answerKeyAccess';

const review = (projectId: string, status: PortfolioReviewStatus, id = 'r1') => ({ id, projectId, status }) as PortfolioReview;
const item = (title: string) => ({ title, detail: `${title} detail` });

describe('hasPaidReview', () => {
  it('unlocks only after payment confirmation, for the same project', () => {
    expect(hasPaidReview([review('splitbill', 'submitted')], 'splitbill')).toBe(true);
    expect(hasPaidReview([review('splitbill', 'closed')], 'splitbill')).toBe(true);
    expect(hasPaidReview([review('splitbill', 'payment_submitted')], 'splitbill')).toBe(false);
    expect(hasPaidReview([review('splitbill', 'expired')], 'splitbill')).toBe(false);
    expect(hasPaidReview([review('ewallet', 'reviewed')], 'splitbill')).toBe(false);
    expect(hasPaidReview(undefined, 'splitbill')).toBe(false);
  });
});

describe('pendingReview', () => {
  it('finds an unpaid or unconfirmed review of the project, with its status', () => {
    expect(pendingReview([review('splitbill', 'awaiting_payment', 'a')], 'splitbill')).toEqual({ id: 'a', status: 'awaiting_payment' });
    expect(pendingReview([review('splitbill', 'payment_submitted', 'b')], 'splitbill')).toEqual({ id: 'b', status: 'payment_submitted' });
    expect(pendingReview([review('splitbill', 'cancelled', 'a')], 'splitbill')).toBeNull();
    expect(pendingReview([review('ewallet', 'awaiting_payment', 'a')], 'splitbill')).toBeNull();
  });
});

describe('resolveAnswerKey', () => {
  const pub = { intro: 'i', items: [item('a'), item('b'), item('c')], lockedCount: 2, teaser: { title: 'd', tag: 'T' } };

  it('shows the free items and the lock without the full key', () => {
    expect(resolveAnswerKey(pub, undefined)).toEqual({ intro: 'i', visible: pub.items, teaser: { title: 'd', tag: 'T' }, lockedCount: 2 });
  });

  it('shows everything with the full key', () => {
    const full = { intro: 'i', items: ['a', 'b', 'c', 'd', 'e'].map(item) };
    expect(resolveAnswerKey(pub, full)).toEqual({ intro: 'i', visible: full.items, teaser: null, lockedCount: 0 });
  });

  it('has no lock for a short key', () => {
    expect(resolveAnswerKey({ items: [item('a')] }, undefined)).toMatchObject({ teaser: null, lockedCount: 0 });
  });
});

describe('answerKeyReviewUrl', () => {
  it('continues a pending review, else starts one', () => {
    expect(answerKeyReviewUrl('splitbill', { id: 'r9', status: 'awaiting_payment' })).toBe('/dashboard/reviews/r9');
    expect(answerKeyReviewUrl('splitbill', null)).toBe('/dashboard/reviews/new?project=splitbill&source=simulator');
  });
});

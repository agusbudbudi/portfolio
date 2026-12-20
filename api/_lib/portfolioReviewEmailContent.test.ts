import { describe, expect, it } from 'vitest';
import { reviewEmailMessages, type ReviewEmailData } from './portfolioReviewEmailContent';

const rubric = [{ id: 'r1', label: 'Lengkap', weight: 1 }, { id: 'r2', label: 'Jelas', weight: 1 }];
const base: ReviewEmailData = {
  reviewId: 'rv_test0001',
  snapshot: {
    projectId: 'splitbill', projectTitle: 'Aplikasi patungan', product: 'Split<Bill>', takenAt: '2026-12-01T00:00:00.000Z',
    phases: [{ id: 'p1', title: 'Test case', assignments: [{ id: 'a1', title: 'TC', content: {}, rubric, selfRubric: [] }] }],
  },
  menteeName: 'Rani Pratiwi', mentorName: 'Dimas', price: 49000, paymentMethodName: 'BCA',
  paymentRejectReason: '<script>x</script>', paymentReviewedAt: '2026-12-15T02:00:00.000Z', slaDueAt: '2026-12-18T02:00:00.000Z',
  reviewedAt: '2026-12-17T00:00:00.000Z', menteeNote: '',
  review: {
    annotations: [], rubric: { a1: ['r1'] }, verdicts: { p1: 'almost' }, summary: '',
    actions: [{ id: 'x1', text: 'Low dulu', priority: 'low' }, { id: 'x2', text: 'Penting', priority: 'high' }],
  },
  actionsDone: { x2: '2026-12-18T00:00:00.000Z' },
  revisionResult: { actions: { x1: false, x2: true }, note: 'Bagus' },
};

describe('portfolio review emails', () => {
  it('sends to the right people per event', () => {
    expect(reviewEmailMessages('payment_confirmed', base).map((m) => m.to)).toEqual(['mentee', 'mentor']);
    expect(reviewEmailMessages('revision_submitted', base).map((m) => m.to)).toEqual(['mentor']);
    expect(reviewEmailMessages('review_sent', base).map((m) => m.to)).toEqual(['mentee']);
  });

  it('escapes admin and learner input in the HTML', () => {
    const [msg] = reviewEmailMessages('payment_rejected', base);
    expect(msg.bodyHtml).not.toContain('<script>');
    expect(msg.bodyHtml).toContain('&lt;script&gt;');
    expect(msg.bodyHtml).toContain('Split&lt;Bill&gt;');
    expect(msg.bodyHtml).toContain('Rp49.000');
  });

  it('review result: score, verdict, high priority first', () => {
    const [msg] = reviewEmailMessages('review_sent', base);
    expect(msg.bodyHtml).toContain('50');
    expect(msg.bodyHtml).toContain('Hampir');
    expect(msg.bodyText.indexOf('Penting')).toBeLessThan(msg.bodyText.indexOf('Low dulu'));
  });

  it('revision counts come from ticks (submitted) and the mentor check (checked)', () => {
    expect(reviewEmailMessages('revision_submitted', base)[0].bodyText).toContain('1 dari 2');
    expect(reviewEmailMessages('revision_checked', base)[0].bodyText).toContain('Perbaikan diterima: 1 dari 2');
  });
});

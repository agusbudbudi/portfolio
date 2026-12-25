import { describe, expect, it } from 'vitest';
import { buildAchievements, formatMonthYear, initials, profileChecklist, sharpGoogleAvatar } from './achievements';
import type { Certificate } from '../../../types/certificate';
import type { PortfolioReview } from '../../../types/portfolioReview';

const cert = (code: string, kind: Certificate['kind'], issuedAt: string, revoked = false): Certificate => ({
  code, kind, programId: `p-${code}`, recipientName: 'Rina', nameChangesLeft: 3,
  snapshot: { title: code, items: [] }, issuedAt, updatedAt: issuedAt, revoked,
});

const review = (id: string, projectId: string, status: PortfolioReview['status'], reviewedAt: string | null): PortfolioReview => ({
  id, projectId, projectTitle: 'Aplikasi e-wallet', product: 'DompetKu', mentorId: 'm', mentorName: 'Agus Budiman',
  status, source: 'simulator', menteeNote: '', price: 0, hasPaymentProof: true, paymentSender: null, paymentMethod: null,
  paymentSubmittedAt: null, paymentRejectReason: null, slaDueAt: null, submittedAt: null, reviewedAt, closedAt: null,
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
});

describe('buildAchievements', () => {
  it('counts active certificates per kind, newest first', () => {
    const a = buildAchievements([
      cert('A', 'course', '2026-12-03T00:00:00Z'),
      cert('B', 'simulator', '2026-12-12T00:00:00Z'),
      cert('C', 'course', '2026-12-05T00:00:00Z', true),
    ], []);
    expect(a.coursesCompleted).toBe(1);
    expect(a.simulatorsCompleted).toBe(1);
    expect(a.certificates.map((c) => c.code)).toEqual(['B', 'A']);
    expect(a.total).toBe(2);
  });

  it('keeps only sent reviews, one badge per project (the latest)', () => {
    const a = buildAchievements([], [
      review('r1', 'ewallet', 'closed', '2026-11-10T00:00:00Z'),
      review('r2', 'ewallet', 'reviewed', '2026-12-10T00:00:00Z'),
      review('r3', 'splitbill', 'in_review', null),
      review('r4', 'shop', 'awaiting_payment', null),
    ]);
    expect(a.reviews).toHaveLength(1);
    expect(a.reviews[0]).toMatchObject({ reviewId: 'r2', projectTitle: 'DompetKu', mentorName: 'Agus Budiman' });
    expect(a.total).toBe(1);
  });

  it('is empty for a new learner', () => {
    expect(buildAchievements([], [])).toMatchObject({ coursesCompleted: 0, simulatorsCompleted: 0, total: 0 });
  });
});

describe('helpers', () => {
  it('builds initials', () => {
    expect(initials('Rina Pratama')).toBe('RP');
    expect(initials('rina')).toBe('R');
    expect(initials('Rina Ayu Pratama')).toBe('RP');
    expect(initials('  ')).toBe('?');
  });

  it('formats month + year in WIB', () => {
    // 31 Oct 20:00 UTC is already 1 Nov in WIB.
    expect(formatMonthYear('2026-10-31T20:00:00Z')).toMatch(/Nov/);
    expect(formatMonthYear('not a date')).toBe('');
  });
});

describe('sharpGoogleAvatar', () => {
  it('asks Google for a bigger photo', () => {
    expect(sharpGoogleAvatar('https://lh3.googleusercontent.com/a/ABC=s96-c')).toBe('https://lh3.googleusercontent.com/a/ABC=s192-c');
    expect(sharpGoogleAvatar('https://lh3.googleusercontent.com/a/ABC')).toBe('https://lh3.googleusercontent.com/a/ABC=s192-c');
  });

  it('leaves other URLs alone', () => {
    const blob = 'https://x.public.blob.vercel-storage.com/a.png';
    expect(sharpGoogleAvatar(blob)).toBe(blob);
  });
});

describe('profileChecklist', () => {
  it('starts with nothing done', () => {
    expect(profileChecklist({ hasCv: false, portfolioStatus: null, certificates: 0 }).filter((s) => s.done)).toHaveLength(0);
  });

  it('counts a draft portfolio as created but not published', () => {
    const steps = profileChecklist({ hasCv: true, portfolioStatus: 'draft', certificates: 1 });
    expect(steps.map((s) => [s.id, s.done])).toEqual([['cv', true], ['portfolio', true], ['publish', false], ['certificate', true]]);
  });
});

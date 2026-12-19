import { describe, expect, it } from 'vitest';
import {
  addWorkingDaysWib, buildReviewSnapshot, canRequestReview, canTransition, formatRupiah, isPaymentExpired,
  isReviewSource, mentorHasCapacity, newReviewId, REVIEW_ID_PATTERN, reviewsOpen, validateMenteeNote,
  validatePaymentSender, validateRejectReason, validateReviewSettings, DEFAULT_REVIEW_SETTINGS,
} from './portfolioReview';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator';

const project = {
  id: 'ewallet',
  title: 'DompetKu: Top Up & Transfer Saldo',
  product: 'DompetKu',
  phases: [
    {
      id: 'p1',
      title: 'Analisa PRD',
      assignments: [
        { id: 'a1', title: 'Pertanyaan ke PM', input: { type: 'textarea' }, rubric: [{ id: 'r1', label: 'Tajam', weight: 2 }] },
      ],
    },
    {
      id: 'p2',
      title: 'Test case',
      assignments: [
        {
          id: 'a2',
          title: 'Test case transfer',
          input: { type: 'list', itemLabel: 'Test case', fields: [{ id: 'title', label: 'Judul', type: 'text' }, { id: 'expected', label: 'Expected', type: 'textarea' }] },
          rubric: [{ id: 'r2', label: 'Boundary', weight: 1 }, { id: 'r3', label: 'Prioritas', weight: 1 }],
        },
      ],
    },
  ],
} as unknown as SimulatorProject;

function progress(done: string[]): ProjectProgress {
  const assignments: ProjectProgress['assignments'] = {};
  if (done.includes('a1')) assignments.a1 = { content: { text: 'Berapa batas transfer?' }, status: 'submitted', checkedRubric: ['r1'], updatedAt: '' };
  if (done.includes('a2')) {
    assignments.a2 = {
      content: { items: [{ title: 'Saldo cukup', expected: 'Saldo berkurang' }, { title: 'Rp0', expected: 'Tombol nonaktif' }] },
      status: 'submitted',
      checkedRubric: ['r2'],
      updatedAt: '',
    };
  }
  return { assignments, updatedAt: '' };
}

describe('status transitions', () => {
  it('follows the payment then review path', () => {
    expect(canTransition('awaiting_payment', 'payment_submitted')).toBe(true);
    expect(canTransition('payment_submitted', 'submitted')).toBe(true);
    expect(canTransition('payment_submitted', 'payment_rejected')).toBe(true);
    expect(canTransition('payment_rejected', 'payment_submitted')).toBe(true);
    expect(canTransition('submitted', 'in_review')).toBe(true);
    expect(canTransition('in_review', 'reviewed')).toBe(true);
    expect(canTransition('reviewed', 'revision_submitted')).toBe(true);
    expect(canTransition('revision_submitted', 'closed')).toBe(true);
  });

  it('lets an admin hand an overdue review back to the queue', () => {
    expect(canTransition('in_review', 'submitted')).toBe(true);
    expect(canTransition('submitted', 'submitted')).toBe(true);
  });

  it('refuses skipping payment or leaving a final status', () => {
    expect(canTransition('awaiting_payment', 'submitted')).toBe(false);
    expect(canTransition('payment_submitted', 'in_review')).toBe(false);
    expect(canTransition('reviewed', 'cancelled')).toBe(false);
    expect(canTransition('closed', 'in_review')).toBe(false);
    expect(canTransition('cancelled', 'awaiting_payment')).toBe(false);
  });
});

describe('working days (WIB)', () => {
  it('skips the weekend', () => {
    // Thu 18 Dec 2026, 10:00 WIB + 3 working days = Tue 23 Dec, 10:00 WIB.
    expect(addWorkingDaysWib('2026-12-18T03:00:00.000Z', 3)).toBe('2026-12-23T03:00:00.000Z');
  });

  it('uses the WIB date, not UTC, near midnight', () => {
    // Fri 18 Dec 2026 23:30 UTC = Sat 19 Dec 06:30 WIB → Mon, Tue, Wed.
    expect(addWorkingDaysWib('2026-12-18T23:30:00.000Z', 3)).toBe('2026-12-22T23:30:00.000Z');
  });

  it('counts a weekday start from the next day', () => {
    // Mon 21 Dec 2026 09:00 WIB + 2 = Wed 23 Dec 09:00 WIB.
    expect(addWorkingDaysWib('2026-12-21T02:00:00.000Z', 2)).toBe('2026-12-23T02:00:00.000Z');
  });
});

describe('payment window', () => {
  it('expires an unpaid request after 48 hours', () => {
    expect(isPaymentExpired('awaiting_payment', '2026-12-18T00:00:00.000Z', '2026-12-19T23:59:00.000Z')).toBe(false);
    expect(isPaymentExpired('awaiting_payment', '2026-12-18T00:00:00.000Z', '2026-12-20T00:01:00.000Z')).toBe(true);
    expect(isPaymentExpired('payment_rejected', '2026-12-18T00:00:00.000Z', '2026-12-21T00:00:00.000Z')).toBe(true);
  });

  it('never expires a proof waiting for the admin', () => {
    expect(isPaymentExpired('payment_submitted', '2026-12-01T00:00:00.000Z', '2026-12-30T00:00:00.000Z')).toBe(false);
  });
});

describe('snapshot', () => {
  it('needs a finished project', () => {
    expect(canRequestReview(project, progress(['a1']))).toBe(false);
    expect(canRequestReview(project, null)).toBe(false);
    expect(canRequestReview(project, progress(['a1', 'a2']))).toBe(true);
  });

  it('freezes content, list fields, rubric and self-assessment', () => {
    const p = progress(['a1', 'a2']);
    const snap = buildReviewSnapshot(project, p, '2026-12-19T00:00:00.000Z');
    expect(snap).toMatchObject({ projectId: 'ewallet', product: 'DompetKu', takenAt: '2026-12-19T00:00:00.000Z' });
    expect(snap.phases.map((ph) => ph.id)).toEqual(['p1', 'p2']);
    const a2 = snap.phases[1].assignments[0];
    expect(a2.fields).toEqual([{ id: 'title', label: 'Judul' }, { id: 'expected', label: 'Expected' }]);
    expect(a2.content.items?.[1]).toEqual({ title: 'Rp0', expected: 'Tombol nonaktif' });
    expect(a2.selfRubric).toEqual(['r2']);
    expect(snap.phases[0].assignments[0].fields).toBeUndefined();

    // Later edits to the progress don't reach the snapshot.
    p.assignments.a2.content.items![1].title = 'diubah';
    p.assignments.a2.checkedRubric.push('r3');
    expect(a2.content.items?.[1].title).toBe('Rp0');
    expect(a2.selfRubric).toEqual(['r2']);
  });
});

describe('input checks', () => {
  it('trims and caps the note', () => {
    expect(validateMenteeNote(undefined)).toEqual({ ok: true, value: '' });
    expect(validateMenteeNote('  fokus bug report ')).toEqual({ ok: true, value: 'fokus bug report' });
    expect(validateMenteeNote('x'.repeat(501)).ok).toBe(false);
    expect(validateMenteeNote(12).ok).toBe(false);
  });

  it('needs a sender name and a reject reason', () => {
    expect(validatePaymentSender('  Rani   Putri ')).toEqual({ ok: true, value: 'Rani Putri' });
    expect(validatePaymentSender('R').ok).toBe(false);
    expect(validateRejectReason('ok').ok).toBe(false);
    expect(validateRejectReason('Nominal kurang').ok).toBe(true);
  });

  it('accepts simulator and course sources only', () => {
    expect(isReviewSource('simulator')).toBe(true);
    expect(isReviewSource('course:fintech-qa-ready')).toBe(true);
    expect(isReviewSource('course:')).toBe(false);
    expect(isReviewSource('email')).toBe(false);
  });

  it('mints review ids', () => {
    for (let i = 0; i < 50; i++) expect(newReviewId()).toMatch(REVIEW_ID_PATTERN);
  });
});

describe('settings', () => {
  it('accepts a full settings document', () => {
    const result = validateReviewSettings({
      prices: { ewallet: 79000 },
      bank: { bankName: ' BCA ', accountNumber: '123 456', accountName: 'Agus' },
      mentors: [{ mentorId: 'agus', quota: 3 }, { mentorId: 'rina' }],
    });
    expect(result).toEqual({
      ok: true,
      settings: {
        prices: { ewallet: 79000 },
        bank: { bankName: 'BCA', accountNumber: '123 456', accountName: 'Agus' },
        mentors: [{ mentorId: 'agus', quota: 3 }, { mentorId: 'rina', quota: 5 }],
      },
    });
  });

  it('reports bad prices, account numbers, quotas and duplicates', () => {
    const result = validateReviewSettings({
      prices: { ewallet: 500, 'Bad Id': 79000 },
      bank: { accountNumber: 'abc' },
      mentors: [{ mentorId: 'agus', quota: 0 }, { mentorId: 'rina' }, { mentorId: 'rina' }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveLength(5);
  });

  it('opens only with a bank account and a mentor', () => {
    expect(reviewsOpen(DEFAULT_REVIEW_SETTINGS)).toBe(false);
    const bank = { bankName: 'BCA', accountNumber: '1', accountName: 'A' };
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, bank })).toBe(false);
    expect(reviewsOpen({ ...DEFAULT_REVIEW_SETTINGS, bank, mentors: [{ mentorId: 'agus', quota: 1 }] })).toBe(true);
  });

  it('checks mentor capacity and formats rupiah', () => {
    expect(mentorHasCapacity(4, 5)).toBe(true);
    expect(mentorHasCapacity(5, 5)).toBe(false);
    expect(formatRupiah(79000)).toBe('Rp79.000');
  });
});

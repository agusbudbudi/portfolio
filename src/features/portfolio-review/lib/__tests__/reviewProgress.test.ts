import { describe, expect, it } from 'vitest';
import { dueLabel, nextStep, progressStep, PROGRESS_STEPS } from '../reviewProgress';

const base = { createdAt: '2026-12-19T03:00:00.000Z', updatedAt: '2026-12-19T03:00:00.000Z', slaDueAt: '2026-12-23T06:51:00.000Z', closedAt: null, paymentRejectReason: null };

describe('review progress', () => {
  it('maps statuses onto the tracker', () => {
    expect(progressStep('awaiting_payment')).toBe(1);
    expect(progressStep('payment_rejected')).toBe(1);
    expect(progressStep('in_review')).toBe(2);
    expect(progressStep('revision_submitted')).toBe(3);
    expect(progressStep('closed')).toBe(PROGRESS_STEPS.length);
    expect(progressStep('cancelled')).toBeNull();
  });

  it('says what happens next, with WIB deadlines', () => {
    expect(nextStep({ ...base, status: 'awaiting_payment' })).toMatchObject({ tone: 'action', detail: expect.stringContaining('21 Des 2026') });
    expect(nextStep({ ...base, status: 'in_review' })).toMatchObject({ tone: 'waiting', detail: 'Hasil review paling lambat 23 Des 2026, 13.51 WIB.' });
    expect(nextStep({ ...base, status: 'payment_rejected', paymentRejectReason: 'Nominal kurang' }).detail).toMatch(/^Nominal kurang\. Unggah ulang/);
    expect(nextStep({ ...base, status: 'expired' }).tone).toBe('ended');
  });
});

describe('due label', () => {
  // Deadline: Wed 23 Dec 2026, 13:51 WIB.
  const due = '2026-12-23T06:51:00.000Z';
  it('counts WIB calendar days', () => {
    expect(dueLabel(due, Date.parse('2026-12-19T03:00:00.000Z'))).toBe('4 hari lagi');
    expect(dueLabel(due, Date.parse('2026-12-22T16:59:00.000Z'))).toBe('Besok'); // 23:59 WIB on the 22nd
    expect(dueLabel(due, Date.parse('2026-12-22T17:30:00.000Z'))).toBe('Hari ini'); // 00:30 WIB on the 23rd
    expect(dueLabel(due, Date.parse('2026-12-22T10:00:00.000Z'))).toBe('Besok');
    expect(dueLabel(due, Date.parse('2026-12-23T07:00:00.000Z'))).toBe('Lewat tenggat');
  });
});

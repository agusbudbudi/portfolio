import { describe, expect, it } from 'vitest';
import { nextStep, progressStep, PROGRESS_STEPS } from '../reviewProgress';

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

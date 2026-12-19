import React from 'react';
import SolidCheckIcon from '../../../components/common/SolidCheckIcon';
import type { PortfolioReview } from '../../../types/portfolioReview';
import { formatReviewDate, progressStep, PROGRESS_STEPS } from '../lib/reviewProgress';

// Five-step tracker for the learner: Diajukan → Pembayaran → Direview mentor →
// Hasil review → Selesai. Horizontal from sm, stacked on phones. A rejected
// payment marks its step red; an ended request (expired/cancelled) shows none.

function stepDate(review: PortfolioReview, index: number): string | null {
  switch (index) {
    case 0: return review.createdAt;
    case 1: return review.submittedAt ?? review.paymentSubmittedAt;
    case 2: return review.reviewedAt ?? review.submittedAt;
    case 3: return review.reviewedAt;
    case 4: return review.closedAt;
    default: return null;
  }
}

const ReviewProgress: React.FC<{ review: PortfolioReview }> = ({ review }) => {
  const current = progressStep(review.status);
  if (current === null) return null;
  const problem = review.status === 'payment_rejected';

  return (
    <ol aria-label="Progres review" className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-5 gap-2 sm:gap-0">
      {PROGRESS_STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        const date = done || active ? stepDate(review, i) : null;
        const dotClass = active
          ? problem ? 'border-red-500 bg-red-50' : 'border-ld-violet bg-ld-lilac'
          : 'border-ld-ash bg-white';
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="relative flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 min-w-0">
            {/* Connector to the next step (desktop). */}
            {i < PROGRESS_STEPS.length - 1 && (
              <span aria-hidden="true" className={`hidden sm:block absolute top-[11px] left-7 right-1 h-0.5 rounded-full ${done ? 'bg-emerald-400' : 'bg-ld-frost'}`} />
            )}
            <span className="relative z-[1] shrink-0 w-6 h-6 flex items-center justify-center bg-white">
              {done ? <SolidCheckIcon size={22} /> : (
                <span className={`w-[18px] h-[18px] rounded-full border-2 ${dotClass}`} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 sm:pr-3">
              <span className={`block text-[13px] leading-tight ${active ? (problem ? 'font-semibold text-red-700' : 'font-semibold text-ld-onyx') : done ? 'text-ld-graphite' : 'text-ld-fog'}`}>
                {active && problem ? 'Bukti ditolak' : label}
                <span className="sr-only">{done ? ' (selesai)' : active ? ' (sekarang)' : ''}</span>
              </span>
              {date && <span className="block mt-0.5 text-[11px] text-ld-slate">{formatReviewDate(date)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

export default ReviewProgress;

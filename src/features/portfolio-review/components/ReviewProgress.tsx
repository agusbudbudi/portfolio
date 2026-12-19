import React from 'react';
import { Check } from 'lucide-react';
import {
  GlassChecklistIcon, GlassDocIcon, GlassFintechIcon, GlassSearchIcon, GlassTrophyIcon, type DuoHue, type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
import type { PortfolioReview } from '../../../types/portfolioReview';
import { formatReviewDate, progressStep, PROGRESS_STEPS } from '../lib/reviewProgress';

// Five-step tracker for the learner, one glass duotone icon per step:
// Diajukan → Pembayaran → Direview mentor → Hasil review → Selesai.
// Done steps keep their colour with a green check badge, the current step sits
// in a blue-ringed tile with a "Sekarang" pill (red when the transfer proof was
// rejected), upcoming steps are grey. A row from sm, a vertical list on phones.
// An ended request (expired/cancelled) shows no tracker.

const ICONS: React.FC<GlassIconProps>[] = [GlassDocIcon, GlassFintechIcon, GlassSearchIcon, GlassChecklistIcon, GlassTrophyIcon];
const GREY: DuoHue = { from: '#dfe3e8', to: '#b4bac6', light: '#cdd2d9' };
const RED: DuoHue = { from: '#fca5a5', to: '#dc2626', light: '#f87171' };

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
    <ol aria-label="Progres review" className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-5 gap-0">
      {PROGRESS_STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        const Icon = ICONS[i];
        const date = done || active ? stepDate(review, i) : null;
        const last = i === PROGRESS_STEPS.length - 1;
        const tile = active
          ? problem ? 'border-red-300 bg-red-50 shadow-[0_0_0_4px_#fee2e2]' : 'border-[#9fd0ff] bg-white shadow-[0_0_0_4px_#e3f2ff]'
          : done ? 'border-ld-frost bg-white' : 'border-ld-frost bg-ld-cloud';
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="relative flex sm:flex-col sm:items-center gap-3.5 sm:gap-2.5 pb-5 sm:pb-0 last:pb-0 min-w-0">
            {/* Connector to the next step: vertical on phones, horizontal from sm. */}
            {!last && (
              <>
                <span aria-hidden="true" className={`sm:hidden absolute left-[23px] top-12 bottom-0 w-0.5 rounded-full ${done ? 'bg-emerald-400' : 'bg-ld-frost'}`} />
                <span aria-hidden="true" className={`hidden sm:block absolute top-6 left-[calc(50%+32px)] right-[calc(-50%+32px)] h-0.5 rounded-full ${done ? 'bg-emerald-400' : 'bg-ld-frost'}`} />
              </>
            )}
            <span className={`relative z-[1] shrink-0 w-12 h-12 rounded-2xl border flex items-center justify-center ${tile}`}>
              <Icon size={30} hue={done || active ? (active && problem ? RED : undefined) : GREY} />
              {done && (
                <span className="absolute -right-1 -bottom-1 w-[18px] h-[18px] rounded-full bg-emerald-500 ring-2 ring-white flex items-center justify-center">
                  <Check size={11} strokeWidth={3.5} className="text-white" aria-hidden="true" />
                </span>
              )}
            </span>
            <span className="min-w-0 pt-1 sm:pt-0 sm:text-center sm:px-1">
              <span className={`block text-[13px] leading-tight ${active ? (problem ? 'font-semibold text-red-700' : 'font-semibold text-ld-onyx') : done ? 'font-medium text-ld-graphite' : 'text-ld-steel'}`}>
                {active && problem ? 'Bukti ditolak' : label}
                <span className="sr-only">{done ? ' (selesai)' : active ? ' (sekarang)' : ''}</span>
              </span>
              {active ? (
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${problem ? 'bg-red-100 text-red-700' : 'bg-ld-lilac text-[#1f6fbf]'}`} aria-hidden="true">
                  Sekarang
                </span>
              ) : date ? (
                <span className="block mt-1 text-[11px] text-ld-slate">{formatReviewDate(date)}</span>
              ) : (
                <span className="block mt-1 text-[11px] text-ld-fog" aria-hidden="true">Menunggu</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

export default ReviewProgress;

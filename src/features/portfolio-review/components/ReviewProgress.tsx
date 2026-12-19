import React from 'react';
import { Check } from 'lucide-react';
import {
  GlassChecklistIcon, GlassDocIcon, GlassFintechIcon, GlassSearchIcon, GlassTrophyIcon, type DuoHue, type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
import type { PortfolioReview } from '../../../types/portfolioReview';
import { formatReviewDate, progressStep, PROGRESS_STEPS } from '../lib/reviewProgress';

// Compact five-step tracker for the learner (Design canvas PR2-Result):
// Diajukan → Pembayaran → Direview mentor → Hasil review → Selesai, one row,
// each step a glass duotone icon tile with its title and date to the right,
// joined by connectors. Done steps keep their colour with a green check badge
// and a green connector, the current step has a blue ring (red when the
// transfer proof was rejected), upcoming steps are grey. On phones only the
// current step shows its text. An ended request (expired/cancelled) shows none.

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

const ReviewProgress: React.FC<{ review: PortfolioReview; className?: string }> = ({ review, className = '' }) => {
  const current = progressStep(review.status);
  if (current === null) return null;
  const problem = review.status === 'payment_rejected';

  return (
    <ol aria-label={`Progres review, langkah ${current + 1} dari ${PROGRESS_STEPS.length}`} className={`m-0 p-0 list-none flex items-center gap-2 sm:gap-2.5 ${className}`}>
      {PROGRESS_STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        const Icon = ICONS[i];
        const date = done || active ? stepDate(review, i) : null;
        const tile = active
          ? problem ? 'border-red-300 bg-red-50 shadow-[0_0_0_3px_#fee2e2]' : 'border-[#9fd0ff] bg-[#f3f9ff] shadow-[0_0_0_3px_#e3f2ff]'
          : done ? 'border-ld-frost bg-white' : 'border-ld-frost bg-ld-cloud';
        const title = active
          ? problem ? 'text-red-700' : 'text-[#1f6fbf]'
          : done ? 'text-ld-onyx' : 'text-ld-steel';
        const sub = active
          ? `${date ? `${formatReviewDate(date)} · ` : ''}sekarang`
          : date ? formatReviewDate(date) : 'Menunggu';
        return (
          <React.Fragment key={label}>
            {i > 0 && <li aria-hidden="true" className={`flex-1 min-w-3 h-0.5 rounded-full ${i <= current ? 'bg-emerald-400' : 'bg-ld-frost'}`} />}
            <li aria-current={active ? 'step' : undefined} className="flex items-center gap-2.5 shrink-0 min-w-0">
              <span className={`relative shrink-0 w-9 h-9 rounded-[10px] border flex items-center justify-center ${tile}`}>
                <Icon size={22} hue={done || active ? (active && problem ? RED : undefined) : GREY} />
                {done && (
                  <span className="absolute -right-1.5 -bottom-1.5 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white flex items-center justify-center">
                    <Check size={9} strokeWidth={4} className="text-white" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className={`min-w-0 ${active ? 'block' : 'sr-only md:not-sr-only md:block'}`}>
                <span className={`block text-[13px] font-semibold leading-tight whitespace-nowrap ${title}`}>
                  {active && problem ? 'Bukti ditolak' : label}
                  <span className="sr-only">{done ? ' (selesai)' : active ? ' (sekarang)' : ''}</span>
                </span>
                <span className={`block mt-0.5 text-[11px] leading-tight whitespace-nowrap ${active ? title : 'text-ld-slate'}`}>{sub}</span>
              </span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
};

export default ReviewProgress;

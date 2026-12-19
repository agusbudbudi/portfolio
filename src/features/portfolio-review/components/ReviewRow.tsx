import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { PortfolioReview } from '../../../types/portfolioReview';
import { nextStep, progressStep, PROGRESS_STEPS, type NextStepTone } from '../lib/reviewProgress';
import ReviewStatusChip from './ReviewStatusChip';
import ProjectPhoneThumb from '../../qa-simulator/components/ProjectPhoneThumb';

// One review in a list: project tile, who/when, what happens next and a slim
// progress bar. `who` is the other party (mentor for the learner, learner for the mentor).

const TONE_TEXT: Record<NextStepTone, string> = {
  action: 'text-ld-violet font-semibold',
  problem: 'text-red-700 font-semibold',
  waiting: 'text-ld-graphite',
  done: 'text-emerald-700',
  ended: 'text-ld-slate',
};

interface Props {
  review: PortfolioReview;
  to: string;
  who: string;
}

const ReviewRow: React.FC<Props> = ({ review, to, who }) => {
  const step = nextStep(review);
  const current = progressStep(review.status);
  const percent = current === null ? 0 : Math.round((Math.min(current, PROGRESS_STEPS.length) / PROGRESS_STEPS.length) * 100);
  return (
    <Link to={to} className="group flex items-stretch rounded-xl border border-ld-frost bg-white overflow-hidden no-underline hover:border-ld-violet transition-colors">
      <ProjectPhoneThumb projectId={review.projectId} className="w-[96px] sm:w-[108px] self-stretch min-h-[104px]" scaleClassName="scale-[0.45] sm:scale-[0.5]" />
      <span className="flex-1 min-w-0 p-3.5 md:p-4">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[15px] font-semibold text-ld-onyx">{review.product}</span>
          <ReviewStatusChip status={review.status} />
        </span>
        <span className="block mt-0.5 text-xs text-ld-slate truncate">{who}</span>
        <span className={`block mt-1.5 text-[13px] leading-snug ${TONE_TEXT[step.tone]}`}>{step.title}</span>
        {current !== null && (
          <span className="mt-2 block h-1.5 rounded-full bg-ld-frost overflow-hidden max-w-[320px]" aria-hidden="true">
            <span className={`block h-full rounded-full ${review.status === 'closed' ? 'bg-emerald-500' : 'bg-ld-violet'}`} style={{ width: `${percent}%` }} />
          </span>
        )}
      </span>
      <ChevronRight size={18} className="shrink-0 self-center mr-3.5 text-ld-ash group-hover:text-ld-violet transition-colors" aria-hidden="true" />
    </Link>
  );
};

export default ReviewRow;

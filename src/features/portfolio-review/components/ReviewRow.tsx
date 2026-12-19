import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { PortfolioReview } from '../../../types/portfolioReview';
import { nextStep, progressStep, PROGRESS_STEPS, type NextStepTone } from '../lib/reviewProgress';
import ReviewStatusChip from './ReviewStatusChip';
import ProjectPhoneThumb from '../../qa-simulator/components/ProjectPhoneThumb';
import { GlassCalendarIcon } from '../../../components/illustration/GlassProgramIcons';
import { formatReviewDate } from '../lib/reviewProgress';
import PersonAvatar from './PersonAvatar';

// One review in a list: phone thumbnail, the other party (photo + name: the
// mentor for the learner, the learner for the mentor), a date with its glass
// calendar icon, what happens next and a slim progress bar.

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
  person: { role: string; name: string; avatar?: string };
  date: { label: string; iso: string | null; withTime?: boolean };
}

const ReviewRow: React.FC<Props> = ({ review, to, person, date }) => {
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
        <span className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px]">
          <span className="inline-flex items-center gap-2 min-w-0">
            <PersonAvatar name={person.name} src={person.avatar} size={24} />
            <span className="text-ld-slate">{person.role}</span>
            <span className="font-medium text-ld-onyx truncate">{person.name}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-ld-slate">
            <GlassCalendarIcon size={20} />
            {date.label} <span className="text-ld-graphite">{formatReviewDate(date.iso, date.withTime)}</span>
          </span>
        </span>
        <span className="mt-2.5 pt-2.5 border-t border-ld-frost/70 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className={`text-[13px] leading-snug ${TONE_TEXT[step.tone]}`}>{step.title}</span>
          {current !== null && (
            <span className="flex items-center gap-2 shrink-0">
              <span className="block w-28 h-1.5 rounded-full bg-ld-frost overflow-hidden" aria-hidden="true">
                <span className={`block h-full rounded-full ${review.status === 'closed' ? 'bg-emerald-500' : 'bg-ld-violet'}`} style={{ width: `${percent}%` }} />
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-ld-slate">{Math.min(current, PROGRESS_STEPS.length)}/{PROGRESS_STEPS.length}</span>
            </span>
          )}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 self-center mr-3.5 text-ld-ash group-hover:text-ld-violet transition-colors" aria-hidden="true" />
    </Link>
  );
};

export default ReviewRow;

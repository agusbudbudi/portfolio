import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, EyeOff } from 'lucide-react';
import type { PublicReviewBadge } from '../../../types/portfolioReview';
import { GlassReviewedSealIcon } from '../../../components/illustration/GlassProgramIcons';
import PersonAvatar from './PersonAvatar';

// "Direview mentor" on a QA Simulator portfolio (PRD Portfolio Review, badge):
// a rosette seal, the reviewing mentor's photo and name and
// the month the review closed. The review itself stays private; the
// owner sees a link to it and whether the badge is public.

interface Props {
  badge: PublicReviewBadge;
  /** Owner view: link to the review and the hidden state. */
  owner?: { reviewId: string; hidden: boolean };
}

const ReviewBadgeCard: React.FC<Props> = ({ badge, owner }) => {
  const month = new Date(badge.closedAt).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  return (
    <div className="relative overflow-hidden rounded-xl border border-ld-frost bg-white p-4 flex items-center gap-3.5 print:hidden">
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 w-36 h-36 rounded-full bg-ld-lilac/50 blur-2xl" />
      <span className="relative shrink-0">
        <GlassReviewedSealIcon size={56} />
      </span>
      <div className="relative min-w-0">
        <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-ld-violet">Direview mentor</p>
        <p className="m-0 mt-0.5 flex items-center gap-1.5 min-w-0">
          <PersonAvatar name={badge.mentorName} src={badge.mentorAvatar} size={20} />
          <span className="text-sm font-semibold text-ld-onyx truncate">{badge.mentorName}</span>
        </p>
        <p className="m-0 text-xs text-ld-slate">Mereview hasil project ini · {month}</p>
        {owner && (
          <p className="m-0 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {owner.hidden && <span className="inline-flex items-center gap-1 text-ld-slate"><EyeOff size={12} aria-hidden="true" />Disembunyikan dari portfolio publik</span>}
            <Link to={`/dashboard/reviews/${owner.reviewId}`} className="inline-flex items-center gap-0.5 font-medium text-ld-violet no-underline hover:underline">Lihat review<ArrowUpRight size={12} aria-hidden="true" /></Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default ReviewBadgeCard;

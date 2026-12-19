import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import type { PublicReviewBadge } from '../../../types/portfolioReview';

// "Direview mentor" on a QA Simulator portfolio (PRD Portfolio Review, badge):
// the mentor's name and when the review closed. The review itself stays
// private; the owner sees a link to it and whether the badge is public.

interface Props {
  badge: PublicReviewBadge;
  /** Owner view: link to the review and the hidden state. */
  owner?: { reviewId: string; hidden: boolean };
}

const ReviewBadgeCard: React.FC<Props> = ({ badge, owner }) => (
  <div className="rounded-xl border border-ld-frost bg-white p-4 flex items-start gap-3 print:hidden">
    <span className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
      <BadgeCheck size={20} aria-hidden="true" />
    </span>
    <div className="min-w-0">
      <p className="m-0 text-sm font-semibold text-ld-onyx">Direview mentor</p>
      <p className="m-0 mt-0.5 text-[13px] text-ld-slate leading-relaxed">
        Hasil project ini sudah direview oleh {badge.mentorName} ({new Date(badge.closedAt).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}).
      </p>
      {owner && (
        <p className="m-0 mt-1.5 text-xs text-ld-slate">
          {owner.hidden ? 'Disembunyikan dari portfolio publik. ' : ''}
          <Link to={`/dashboard/reviews/${owner.reviewId}`} className="text-ld-violet">Lihat review</Link>
        </p>
      )}
    </div>
  </div>
);

export default ReviewBadgeCard;

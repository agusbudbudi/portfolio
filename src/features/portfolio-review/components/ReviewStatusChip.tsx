import React from 'react';
import type { PortfolioReviewStatus } from '../../../types/portfolioReview';
import { REVIEW_STATUS_LABELS } from '../../../lib/portfolioReview';

const TONE: Record<PortfolioReviewStatus, string> = {
  awaiting_payment: 'bg-amber-50 text-amber-800',
  payment_submitted: 'bg-amber-50 text-amber-800',
  payment_rejected: 'bg-red-50 text-red-700',
  submitted: 'bg-ld-lilac text-[#1f6fbf]',
  in_review: 'bg-ld-lilac text-[#1f6fbf]',
  reviewed: 'bg-emerald-50 text-emerald-700',
  revision_submitted: 'bg-ld-lilac text-[#1f6fbf]',
  closed: 'bg-emerald-50 text-emerald-700',
  expired: 'bg-ld-cloud text-ld-slate',
  cancelled: 'bg-ld-cloud text-ld-slate',
};

const ReviewStatusChip: React.FC<{ status: PortfolioReviewStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${TONE[status]}`}>
    {REVIEW_STATUS_LABELS[status]}
  </span>
);

export default ReviewStatusChip;

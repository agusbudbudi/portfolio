import React from 'react';
import type { PortfolioReviewStatus } from '../../../types/portfolioReview';
import { REVIEW_STATUS_LABELS } from '../../../lib/portfolioReview';
import StatusBadge, { type StatusBadgeTone } from '../../admin/components/shared/StatusBadge';

// Review status on the shared StatusBadge chip (same look as bookings,
// portfolios and users): amber = waiting on the learner's payment, violet =
// with the admin or mentor, emerald = result ready / done, red = rejected.
const TONE: Record<PortfolioReviewStatus, StatusBadgeTone> = {
  awaiting_payment: 'amber',
  payment_submitted: 'amber',
  payment_rejected: 'red',
  submitted: 'violet',
  in_review: 'violet',
  reviewed: 'emerald',
  revision_submitted: 'violet',
  closed: 'emerald',
  expired: 'slate',
  cancelled: 'slate',
};

const ReviewStatusChip: React.FC<{ status: PortfolioReviewStatus }> = ({ status }) => (
  <StatusBadge tone={TONE[status]} className="whitespace-nowrap">{REVIEW_STATUS_LABELS[status]}</StatusBadge>
);

export default ReviewStatusChip;

import React from 'react';
import { BadgePercent } from 'lucide-react';

// "Hemat 34%" label: red-to-rose gradient tag with a percent icon. Used for
// the mentoring session price in the booking wizard summary and on the landing
// pricing card. Percent from planDiscount() in mentoring/data/pricingPlans.

const SIZE = {
  sm: { box: 'pl-1.5 pr-2 py-0.5 text-[10px] gap-1', icon: 12 },
  md: { box: 'pl-2 pr-2.5 py-1 text-xs gap-1.5', icon: 14 },
} as const;

const DiscountBadge: React.FC<{ percent: number; size?: keyof typeof SIZE; className?: string }> = ({
  percent,
  size = 'sm',
  className = '',
}) => (
  <span
    className={`inline-flex items-center rounded-[3px] bg-gradient-to-r from-red-500 to-rose-500 text-white font-semibold tracking-wide ${SIZE[size].box} ${className}`}
  >
    <BadgePercent size={SIZE[size].icon} strokeWidth={2.25} aria-hidden="true" /> Hemat {percent}%
  </span>
);

export default DiscountBadge;

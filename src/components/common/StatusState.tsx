import React from 'react';

/** Shared button looks for StatusState actions (Link or button). */
export const STATUS_PRIMARY = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline border-none cursor-pointer transition-colors';
export const STATUS_SECONDARY = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite no-underline cursor-pointer hover:border-ld-violet hover:text-ld-violet transition-colors';

interface StatusStateProps {
  /** Art above the heading (an illustration component). */
  illustration?: React.ReactNode;
  eyebrow?: string;
  title: string;
  message: React.ReactNode;
  /** Buttons/links; laid out side by side (stacked on phones, first one on top). */
  actions?: React.ReactNode;
  /** Smaller type and spacing, for drawers, cards and tabs. */
  compact?: boolean;
  /** 'alert' for errors so screen readers announce them. */
  role?: 'alert' | 'status';
  /** Heading element for the full size: h1 on a page of its own, h2 inside a section. */
  heading?: 'h1' | 'h2' | 'h3';
  className?: string;
}

/**
 * One empty / error / not-found state: illustration, heading, message and
 * actions, centred. Used across QA Course pages so every state reads the same.
 */
const StatusState: React.FC<StatusStateProps> = ({ illustration, eyebrow, title, message, actions, compact = false, role, heading: Heading = 'h1', className = '' }) => (
  <div role={role} className={`font-ld-sans text-center ${className}`}>
    {illustration && <div className={`mx-auto ${compact ? 'w-36' : 'w-52 sm:w-60'}`}>{illustration}</div>}
    {eyebrow && <p className={`m-0 ${illustration ? 'mt-3' : ''} text-[11px] font-semibold uppercase tracking-widest text-ld-violet`}>{eyebrow}</p>}
    {compact ? (
      <p className="m-0 mt-2 text-sm font-semibold text-ld-onyx">{title}</p>
    ) : (
      <Heading className={`m-0 ${eyebrow ? 'mt-1.5' : 'mt-4'} font-ld-display ${Heading === 'h1' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} font-semibold text-ld-onyx tracking-[-0.02em] text-balance`}>{title}</Heading>
    )}
    <p className={`m-0 mx-auto ${compact ? 'mt-1 text-xs max-w-xs' : 'mt-3 text-sm sm:text-base max-w-md'} leading-relaxed text-ld-slate text-pretty`}>{message}</p>
    {actions && (
      <div className={`${compact ? 'mt-4' : 'mt-7'} flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5`}>{actions}</div>
    )}
  </div>
);

export default StatusState;

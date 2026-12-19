import React from 'react';

// "New" label for a just-launched feature: gold with a 3D look like
// PremiumBadge (amber gradient, darker bottom edge, lit top), square-ish to
// sit next to nav text. Reads on white and on the blue hero header. Used by
// the site header and the member dashboard sidebar.

export const NEW_BADGE_CLASS =
  'inline-flex items-center shrink-0 px-1.5 py-1 rounded-sm border border-amber-500/60 bg-gradient-to-b from-amber-200 via-amber-300 to-amber-400 ' +
  'text-[10px] font-semibold leading-none tracking-wide text-amber-950 ' +
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_0_#d97706]';

const NewBadge: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children = 'New', className = '' }) => (
  <span className={`${NEW_BADGE_CLASS} ${className}`}>{children}</span>
);

export default NewBadge;

import React, { useId } from 'react';

import type { ProofIconKind } from '../data';

export type { ProofIconKind };

// Same icon system as the case study thumbnails (scripts/portfolio-thumbs/build.ts):
// 48×48, brand gradient body, white detail, one accent (green pass / honey).
const BLUE = ['#6cb8ff', '#2f6bff'] as const;
const VIOLET = ['#9d8cff', '#3b9eff'] as const;
const GREEN = '#2EA043';
const HONEY = '#F5B301';

const Gradient: React.FC<{ id: string; stops: readonly [string, string] }> = ({ id, stops }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={stops[0]} />
      <stop offset="1" stopColor={stops[1]} />
    </linearGradient>
  </defs>
);

const white = { fill: 'none', stroke: '#fff', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONS: Record<ProofIconKind, (g: string) => React.ReactNode> = {
  // Test case sheet drafted by AI (honey spark), accepted in review (green check).
  'ai-check': (g) => (
    <>
      <Gradient id={g} stops={BLUE} />
      <rect x="6" y="7" width="27" height="34" rx="6" fill={`url(#${g})`} />
      <g fill="#fff">
        <circle cx="13" cy="16" r="2.6" />
        <circle cx="13" cy="24.5" r="2.6" />
        <circle cx="13" cy="33" r="2.6" />
      </g>
      <g fill="#fff" opacity="0.9">
        <rect x="18" y="14.6" width="10" height="2.8" rx="1.4" />
        <rect x="18" y="23.1" width="8" height="2.8" rx="1.4" />
        <rect x="18" y="31.6" width="6" height="2.8" rx="1.4" />
      </g>
      <path d="M39 3.5l1.3 3.4 3.4 1.3-3.4 1.3L39 12.9l-1.3-3.4-3.4-1.3 3.4-1.3Z" fill={HONEY} />
      <circle cx="35" cy="36" r="8.5" fill={GREEN} stroke="#fff" strokeWidth="2.5" />
      <path d="M31.4 36.1l2.5 2.5 4.7-4.9" {...white} strokeWidth="2.3" />
    </>
  ),
  // Stopwatch with a lightning badge: a cycle cut from hours to minutes.
  timer: (g) => (
    <>
      <Gradient id={g} stops={BLUE} />
      <rect x="17" y="3" width="10" height="5" rx="2.5" fill="#fff" stroke="#9cccff" strokeWidth="1.5" />
      <rect x="20.5" y="7" width="3" height="4" fill="#9cccff" />
      <rect x="33" y="10" width="4" height="6" rx="2" transform="rotate(45 35 13)" fill="#9cccff" />
      <circle cx="22" cy="26" r="16" fill={`url(#${g})`} />
      <circle cx="22" cy="26" r="11" fill="#fff" opacity="0.25" />
      <path d="M22 26V17.5M22 26l5.5 3.2" {...white} strokeWidth="3" />
      <circle cx="22" cy="26" r="2.4" fill="#fff" />
      <circle cx="37" cy="37" r="8.5" fill={HONEY} stroke="#fff" strokeWidth="2.5" />
      <path d="M38.2 31.8l-4.4 6h3.6l-1.2 5 4.4-6h-3.6Z" fill="#fff" />
    </>
  ),
  // Browser window running a script on repeat.
  automation: (g) => (
    <>
      <Gradient id={g} stops={VIOLET} />
      <rect x="4" y="7" width="34" height="30" rx="6" fill={`url(#${g})`} />
      <rect x="4" y="7" width="34" height="8" rx="4" fill="#fff" opacity="0.25" />
      <g fill="#fff">
        <circle cx="9.5" cy="11" r="1.4" />
        <circle cx="14" cy="11" r="1.4" />
      </g>
      <path d="M11.5 20.5v10l8.5-5Z" fill="#fff" strokeLinejoin="round" stroke="#fff" strokeWidth="1.5" />
      <g fill="#fff" opacity="0.9">
        <rect x="23" y="20" width="9" height="2.8" rx="1.4" />
        <rect x="23" y="26" width="6" height="2.8" rx="1.4" />
      </g>
      <circle cx="36" cy="36" r="8.5" fill={GREEN} stroke="#fff" strokeWidth="2.5" />
      <path d="M32.4 36a3.6 3.6 0 0 1 6.4-2.3M39.6 36a3.6 3.6 0 0 1-6.4 2.3" {...white} strokeWidth="2" />
      <path d="M39.3 31.6v2.5h-2.5M32.7 40.4v-2.5h2.5" {...white} strokeWidth="2" />
    </>
  ),
  // Bug under a magnifier: a defect caught.
  bug: (g) => (
    <>
      <Gradient id={g} stops={VIOLET} />
      <g {...white} stroke="#9d8cff" strokeWidth="2.6">
        <path d="M9 18l-4-3M9 26H3.5M9.5 33l-4 4M31 18l4-3M31 26h5.5" />
        <path d="M15.5 9.5l-2-3M24.5 9.5l2-3" />
      </g>
      <path d="M13 15a7 7 0 0 1 14 0Z" fill="#9d8cff" />
      <rect x="9" y="14" width="22" height="27" rx="11" fill={`url(#${g})`} />
      <path d="M20 17v22" stroke="#fff" strokeWidth="2.4" opacity="0.9" />
      <g fill="#fff" opacity="0.9">
        <circle cx="15" cy="24" r="2" />
        <circle cx="25" cy="24" r="2" />
        <circle cx="15.5" cy="32" r="1.6" />
      </g>
      <circle cx="34" cy="32" r="7" fill="#fff" stroke={HONEY} strokeWidth="3.2" />
      <path d="M39.3 37.3l4.7 4.7" stroke={HONEY} strokeWidth="3.8" strokeLinecap="round" />
    </>
  ),
};

/** Duotone illustration icon on a glass tile (.pp-glass in ../theme.css). */
const ProofIcon: React.FC<{ kind: ProofIconKind; className?: string }> = ({ kind, className = '' }) => {
  const id = `proof-${useId().replace(/:/g, '')}`;
  return (
    <span
      className={`pp-glass grid place-items-center rounded-[14px] ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-[68%] h-[68%]">
        {ICONS[kind](id)}
      </svg>
    </span>
  );
};

export default ProofIcon;

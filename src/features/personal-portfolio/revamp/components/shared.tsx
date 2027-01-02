import React from 'react';
import { usePauseOffscreen } from '../usePauseOffscreen';

export const Tag: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <span className={`px-2.5 py-1 rounded-full text-xs ${dark ? 'bg-white/10 text-white' : 'bg-ld-lilac text-[var(--pp-ink)]'}`}>
    {children}
  </span>
);

export type Glow = 'hero' | 'heroShort' | 'left' | 'footer';

// Aurora behind the dark bands (butternut.ai style): blurred colour blobs on
// black that drift slowly (still under reduced motion). 'hero' = the home
// hero's curved ribbon (HeroRibbon below, no blobs); 'heroShort' = the
// top glow of the shorter heroes (about, projects, case studies); 'left' = panels;
// 'footer' = the warm band the footer card floats on. Styles: ../theme.css (.pp-aurora).
const BLOBS: Record<Glow, { className: string; color: string }[]> = {
  hero: [],
  heroShort: [],
  left: [
    { className: 'w-[44%] h-[80%] left-[-4%] top-[0%]', color: '#7c6dff' },
    { className: 'w-[26%] h-[60%] left-[24%] top-[-20%]', color: '#e04fb4' },
    { className: 'w-[30%] h-[60%] right-[-6%] bottom-[-30%]', color: '#f08a3c' },
  ],
  footer: [
    { className: 'w-[40%] h-[90%] left-[-6%] bottom-[-40%]', color: '#f08a3c' },
    { className: 'w-[36%] h-[90%] left-[30%] bottom-[-45%]', color: '#e04fb4' },
    { className: 'w-[40%] h-[90%] right-[-6%] bottom-[-40%]', color: '#4f46e5' },
  ],
};


/**
 * Home hero: a soft U of light. It comes down from above the top left, bends under
 * the headline (lowest point ~40% down) and rises back
 * out past the top right. A wide, heavily blurred stroke for the glow and a
 * thinner, brighter core along the same curve, drifting slowly (.pp-ribbon in
 * ../theme.css; still under reduced motion).
 */
// Symmetric cubic, wide and shallow: the arms start well past the sides so they
// don't climb steeply, and the lowest point is y = 0.25 * -120 + 0.75 * 520 = 360 (of 900).
// `short` (about, projects): top glow only. Home's wide U lifted almost out of the
// hero: its lowest point is y = 0.25 * -420 + 0.75 * 240 = 75 of 520 (~14%), so only
// a soft band along the top edge shows, brighter where the arms rise in the corners.
const RIBBONS = {
  tall: { box: '0 0 1440 900', d: 'M-340 -120 C 260 520, 1180 520, 1780 -120', glow: 260, core: 90 },
  short: { box: '0 0 1440 520', d: 'M-340 -420 C 260 240, 1180 240, 1780 -420', glow: 260, core: 90 },
} as const;

const HeroRibbon: React.FC<{ size: keyof typeof RIBBONS }> = ({ size }) => {
  const r = RIBBONS[size];
  return (
  <svg className="pp-ribbon" viewBox={r.box} preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="pp-ribbon-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1440" y2="0">
        <stop offset="0" stopColor="#2f6bff" />
        <stop offset="0.35" stopColor="#7c6dff" />
        <stop offset="0.65" stopColor="#e04fb4" />
        <stop offset="1" stopColor="#f08a3c" />
      </linearGradient>
    </defs>
    <g className="pp-ribbon-glow">
      <path d={r.d} fill="none" stroke="url(#pp-ribbon-grad)" strokeWidth={r.glow} strokeLinecap="round" />
    </g>
    <g className="pp-ribbon-core">
      <path d={r.d} fill="none" stroke="url(#pp-ribbon-grad)" strokeWidth={r.core} strokeLinecap="round" />
    </g>
  </svg>
  );
};

export const DarkBackdrop: React.FC<{ glow?: Glow }> = ({ glow = 'hero' }) => {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
  <div ref={ref} aria-hidden="true" className={`pp-aurora ${glow === 'footer' ? 'pp-aurora-up' : ''}`}>
    {glow === 'hero' || glow === 'heroShort' ? (
      <HeroRibbon size={glow === 'hero' ? 'tall' : 'short'} />
    ) : (
      BLOBS[glow].map((b) => <span key={b.className} className={b.className} style={{ background: b.color }} />)
    )}
  </div>
  );
};

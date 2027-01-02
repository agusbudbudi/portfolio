import React, { useId } from 'react';
import { usePauseOffscreen } from '../usePauseOffscreen';

/**
 * "Fewer bugs. Faster releases." in one small scene, for the home bento's tall
 * tile: a glass release card whose checks all passed, a rocket lifting off its
 * corner with a speed trail, and a bug crossed out at the card's edge. Drawn
 * for the dark theme: a soft violet-pink aura, glass with the .pp-card gradient rim,
 * the portfolio's lilac to violet for the rocket and checks, the hero ribbon's pink
 * to orange for the flame.
 * The rocket floats (.pp-rocket in ../theme.css, still under reduced motion).
 * Decorative: aria-hidden, the tile's text says the same thing.
 */
const ReleaseIllustration: React.FC<{ className?: string }> = ({ className }) => {
  const id = useId().replace(/:/g, '');
  const rocket = `${id}-rocket`;
  const flame = `${id}-flame`;
  const check = `${id}-check`;
  const aura = `${id}-aura`;
  const rim = `${id}-rim`;
  const glass = `${id}-glass`;
  const exhaust = `${id}-exhaust`;
  const ref = usePauseOffscreen<SVGSVGElement>();
  return (
    <svg ref={ref} viewBox="0 0 220 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={rocket} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3f0ff" />
          <stop offset="1" stopColor="#9d8cff" />
        </linearGradient>
        <linearGradient id={flame} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f08a3c" />
          <stop offset="1" stopColor="#e04fb4" stopOpacity="0" />
        </linearGradient>
        {/* soft aurora behind the scene, the page's violet into the ribbon's pink */}
        <radialGradient id={aura} cx="0.5" cy="0.55" r="0.5">
          <stop offset="0" stopColor="#7c6dff" stopOpacity="0.38" />
          <stop offset="0.55" stopColor="#e04fb4" stopOpacity="0.14" />
          <stop offset="1" stopColor="#e04fb4" stopOpacity="0" />
        </radialGradient>
        {/* card border like .pp-card: lilac at the corners, faint in between */}
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b4aaff" stopOpacity="0.6" />
          <stop offset="0.4" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#7c6dff" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={glass} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.11" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.03" />
        </linearGradient>
        <radialGradient id={exhaust} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e04fb4" stopOpacity="0.5" />
          <stop offset="1" stopColor="#e04fb4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={check} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#7c6dff" />
        </linearGradient>
      </defs>

      <ellipse cx="112" cy="124" rx="110" ry="76" fill={`url(#${aura})`} />

      {/* Release card (glass) with three passed checks */}
      <g>
        <rect x="26" y="78" width="138" height="100" rx="18" fill={`url(#${glass})`} stroke={`url(#${rim})`} strokeWidth="1.2" />
        <rect x="26" y="78" width="138" height="26" rx="18" fill="#ffffff" fillOpacity="0.05" />
        <circle cx="42" cy="91" r="3" fill="#ffffff" fillOpacity="0.3" />
        <circle cx="52" cy="91" r="3" fill="#ffffff" fillOpacity="0.3" />
        <circle cx="62" cy="91" r="3" fill="#ffffff" fillOpacity="0.3" />
        {[118, 138, 158].map((y, i) => (
          <g key={y}>
            <circle cx="48" cy={y} r="7.5" fill={`url(#${check})`} />
            <path d={`M44.6 ${y}l2.4 2.4 4.4-4.6`} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="62" y={y - 3} width={[70, 56, 64][i]} height="6" rx="3" fill="#d8d0ff" fillOpacity="0.24" />
          </g>
        ))}
      </g>

      {/* Bug, crossed out, at the card's bottom left edge (same build as GlassBugIcon:
          domed head, rounded body with a seam and spots, curved legs, antennae) */}
      <g transform="translate(18 156)">
        <circle r="18" fill="#15132a" />
        <circle r="18" fill={`url(#${glass})`} stroke={`url(#${rim})`} strokeWidth="1.2" />
        {/* scaled so the legs end ~10 from the centre: clear padding inside the 18 circle */}
        <g transform="scale(0.72) translate(0 -0.5)">
          <path
            d="M-6 -1.5q-4 -1.6-6.5-4.5M-6.5 3.5h-6.5M-6 8q-4 1.6-6.5 4.5M6 -1.5q4 -1.6 6.5-4.5M6.5 3.5h6.5M6 8q4 1.6 6.5 4.5M-2.6 -9.5q-1.4-3-4-4M2.6 -9.5q1.4-3 4-4"
            fill="none"
            stroke="#b4aaff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M-4.2 -6.5a4.2 4.2 0 0 1 8.4 0z" fill={`url(#${check})`} />
          <rect x="-6.5" y="-6.5" width="13" height="18" rx="6.5" fill={`url(#${check})`} />
          <path d="M0 -4.5v14" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="-3" cy="0" r="1.2" fill="#fff" fillOpacity="0.85" />
          <circle cx="3" cy="4.5" r="1.2" fill="#fff" fillOpacity="0.85" />
        </g>
        {/* strike: a dark gap under the pink line keeps it readable over the body */}
        <path d="M-9 9 9 -9" stroke="#15132a" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M-9 9 9 -9" stroke="#f472b6" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Speed trail from the card corner to the rocket */}
      <g stroke="#c4b5fd" strokeLinecap="round" strokeOpacity="0.55">
        <path d="M148 102 170 80" strokeWidth="2.4" strokeDasharray="1 7" />
        <path d="M136 90 158 68" strokeWidth="2" strokeDasharray="1 7" strokeOpacity="0.35" />
        <path d="M160 114 182 92" strokeWidth="2" strokeDasharray="1 7" strokeOpacity="0.35" />
      </g>

      {/* Rocket, tilted up and to the right, with a pink glow under its flame */}
      <g className="pp-rocket">
        <circle cx="158" cy="82" r="26" fill={`url(#${exhaust})`} />
        <g transform="translate(182 58) rotate(45)">
          <path d="M-5 20 0 38 5 20z" fill={`url(#${flame})`} />
          <path d="M-9 8-17 18-9 18zM9 8l8 10H9z" fill="#7c6dff" />
          <path d="M0-26C10-16 11 0 9 18H-9C-11 0-10-16 0-26z" fill={`url(#${rocket})`} />
          <circle cy="-4" r="5.2" fill="#2a1f8f" />
          <circle cx="1.6" cy="-5.6" r="1.6" fill="#fff" fillOpacity="0.85" />
          <path d="M-5 18h10" stroke="#7c6dff" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      {/* A couple of sparkles */}
      <path d="M118 36l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#e9e4ff" fillOpacity="0.8" />
      <circle cx="206" cy="108" r="2.2" fill="#e9e4ff" fillOpacity="0.5" />
    </svg>
  );
};

export default ReleaseIllustration;

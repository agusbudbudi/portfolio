import React from 'react';
import { C } from '../../components/illustration/illustrationKit';

// Certificate of Completion illustration: a tilted certificate sheet (logo,
// eyebrow, name line with the blue accent bar) and a ribboned blue seal with a
// check, plus sparkles and the brand pixel mosaic. Drawn for the dark Midnight
// card on the course graduation page; brand palette only (docs/DESIGN.md).
// Sparkles twinkle unless the user prefers reduced motion. Decorative.

const DEEP = '#1a74d4';

const Sparkle: React.FC<{ x: number; y: number; r: number; fill: string; delay?: string }> = ({ x, y, r, fill, delay = '0s' }) => (
  <path
    d={`M${x} ${y - r}C${x + r * 0.18} ${y - r * 0.18} ${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}C${x + r * 0.18} ${y + r * 0.18} ${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}C${x - r * 0.18} ${y + r * 0.18} ${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}C${x - r * 0.18} ${y - r * 0.18} ${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`}
    fill={fill}
    className="motion-safe:animate-[cert-twinkle_2.8s_ease-in-out_infinite]"
    style={{ animationDelay: delay, transformBox: 'fill-box', transformOrigin: 'center' }}
  />
);

const CertificateIllustration: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 96 80" className={className} aria-hidden="true" fill="none">
    {/* pixel mosaic, top left */}
    <rect x="4" y="6" width="4" height="4" rx="1" fill={C.blue} opacity="0.55" />
    <rect x="10" y="6" width="4" height="4" rx="1" fill={C.blue} opacity="0.25" />
    <rect x="4" y="12" width="4" height="4" rx="1" fill={C.blue} opacity="0.3" />

    {/* certificate sheet */}
    <g transform="rotate(-6 42 36)">
      <rect x="12" y="12" width="60" height="46" rx="4" fill={C.white} />
      <rect x="15.5" y="15.5" width="53" height="39" rx="2" stroke={C.wash} strokeWidth="1" />
      {/* logo + eyebrow */}
      <rect x="20" y="20" width="5" height="5" rx="1.4" fill={C.blue} />
      <rect x="27.5" y="21.3" width="14" height="2.4" rx="1.2" fill={C.ash} />
      {/* name, accent bar, body lines */}
      <rect x="20" y="30" width="34" height="4.6" rx="2.3" fill={C.graphite} />
      <rect x="20" y="37.6" width="10" height="2" rx="1" fill={C.blue} />
      <rect x="20" y="43" width="26" height="2.2" rx="1.1" fill={C.ash} />
      <rect x="20" y="47.6" width="19" height="2.2" rx="1.1" fill={C.ash} />
    </g>

    {/* seal ribbons */}
    <path d="M64 58.5 60.5 75l5-3.2 3.4 4.6 2.6-16.4z" fill={DEEP} />
    <path d="M80 58.5 83.5 75l-5-3.2-3.4 4.6-2.6-16.4z" fill={C.blue} />
    {/* seal */}
    <circle cx="72" cy="52" r="14" fill={C.blue} />
    <circle cx="72" cy="52" r="14" fill="url(#cert-seal-shine)" />
    <circle cx="72" cy="52" r="10.4" stroke={C.white} strokeOpacity="0.55" strokeWidth="1" />
    <path d="m66.6 52.4 3.7 3.7 7.2-7.6" stroke={C.white} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

    {/* sparkles */}
    <Sparkle x={86} y={14} r={5.5} fill={C.wash} />
    <Sparkle x={91} y={30} r={2.8} fill={C.blue} delay="0.9s" />
    <Sparkle x={7} y={58} r={3.4} fill={C.wash} delay="1.6s" />

    <defs>
      <linearGradient id="cert-seal-shine" x1="62" y1="40" x2="82" y2="64" gradientUnits="userSpaceOnUse">
        <stop stopColor={C.white} stopOpacity="0.35" />
        <stop offset="0.55" stopColor={C.white} stopOpacity="0" />
        <stop offset="1" stopColor={DEEP} stopOpacity="0.45" />
      </linearGradient>
    </defs>
  </svg>
);

export default CertificateIllustration;

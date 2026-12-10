import React from 'react';

// "Sertifikat valid" label on the verification page. Same 3D construction as
// PremiumBadge (top-lit vertical gradient, glossy upper half, shine sweep;
// no drop shadow) but in the brand blue:
// gold stays reserved for paid products. The sweep reuses the premium-shine
// keyframes and honours prefers-reduced-motion via motion-safe.

// Lucide's BadgeCheck geometry (symmetric scalloped seal), filled solid so it
// reads crisply at 16px on the light pill; a thin light rim keeps it off the
// gradient.
const Seal: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
    <path
      d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
      fill="#1a74d4"
    />
    <path d="m8.5 12.2 2.4 2.4 4.6-4.9" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const VerifiedBadge: React.FC<{ label?: string; className?: string }> = ({ label = 'Sertifikat valid', className = '' }) => (
  <span
    className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-full border border-[#3b9eff]/45 bg-gradient-to-b from-[#f2f9ff] via-[#dcefff] to-[#b8ddff] px-3 py-1.5 text-[13px] font-semibold leading-none tracking-wide text-[#0b4f9c] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${className}`}
  >
    <Seal size={17} />
    {label}
    {/* glossy top half: reads as a rounded, lit surface */}
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full bg-gradient-to-b from-white/45 to-white/0" />
    {/* shine sweep */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/70 motion-safe:animate-[premium-shine_3.2s_ease-in-out_infinite]"
    />
  </span>
);

export default VerifiedBadge;

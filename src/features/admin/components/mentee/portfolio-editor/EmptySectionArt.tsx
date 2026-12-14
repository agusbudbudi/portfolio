import React from 'react';
import { C } from '../../../../../components/illustration/illustrationKit';
import type { IconProps } from '../../../../../components/illustration/ProductIcons';

// Empty-state art for a portfolio section list: a blank entry card (dashed
// slot, placeholder lines) on a stacked card, with the section's own brand
// icon in front and a blue "+" badge. Same flat-vector language as
// EmptyPortfolioIllustration. Decorative.
const EmptySectionArt: React.FC<{ icon: React.FC<IconProps>; className?: string }> = ({ icon: Icon, className = '' }) => (
  <div className={`relative w-[176px] h-[112px] ${className}`} aria-hidden="true">
    <svg viewBox="0 0 220 140" width="176" height="112" fill="none" className="absolute inset-0">
      {/* ground shadow */}
      <ellipse cx="110" cy="130" rx="74" ry="6" fill={C.frost} />

      {/* pixel blocks */}
      <rect x="14" y="26" width="12" height="12" rx="3" fill={C.whisper} />
      <rect x="28" y="40" width="8" height="8" rx="2" fill={C.wash} />
      <rect x="192" y="16" width="11" height="11" rx="3" fill={C.wash} />
      <rect x="200" y="96" width="8" height="8" rx="2" fill={C.whisper} />

      {/* card behind */}
      <rect x="62" y="12" width="124" height="74" rx="12" fill={C.whisper} stroke={C.wash} strokeWidth="2" />

      {/* entry card */}
      <rect x="36" y="28" width="140" height="88" rx="13" fill={C.white} stroke={C.graphite} strokeWidth="2.5" />
      <rect x="50" y="44" width="30" height="30" rx="8" fill={C.whisper} stroke={C.blue} strokeWidth="2" strokeDasharray="4 3" />
      <rect x="90" y="48" width="58" height="8" rx="4" fill={C.ash} />
      <rect x="90" y="62" width="40" height="7" rx="3.5" fill={C.frost} />
      <rect x="50" y="88" width="104" height="7" rx="3.5" fill={C.frost} />
      <rect x="50" y="100" width="70" height="7" rx="3.5" fill={C.frost} />
    </svg>

    {/* the section's icon in front, with an add badge */}
    <span className="absolute right-[5px] bottom-[2px] drop-shadow-[0_6px_10px_rgba(39,40,53,0.12)]">
      <Icon size={48} />
    </span>
    <span className="absolute right-0 bottom-[40px] w-[21px] h-[21px] rounded-full bg-ld-violet border-2 border-ld-graphite flex items-center justify-center">
      <svg width="10" height="10" viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
    </span>
  </div>
);

export default EmptySectionArt;

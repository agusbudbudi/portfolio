import React from 'react';
import MentorMark from '../illustration/MentorMark';

// Landing hero with a curved bottom edge (home "/", /mentoring, /kerjasama).
// One band that ends in a single elliptical arc and clips everything inside it,
// so a cut-out standing on the band's bottom edge (the `visual`) is cut by the
// same curve. Two columns on desktop: `copy` centred vertically, `visual` flush
// on the bottom. Below lg they stack (copy first). The page under the band shows
// through the corners (`bg-ld-canvas`).
//
// tone 'blue'     brand-blue gradient (home)
// tone 'midnight' the dark /mentoring background (midnight gradient + blue glows)

export type CurvedHeroTone = 'blue' | 'midnight';

const TONE_BG: Record<CurvedHeroTone, string> = {
  blue: 'bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_45%,#3b9eff_70%,#6fbaff_100%)]',
  midnight: 'bg-ld-midnight',
};

const TONE_GLOW: Record<CurvedHeroTone, string> = {
  blue:
    'bg-[radial-gradient(ellipse_60%_55%_at_85%_15%,rgba(255,255,255,0.22),transparent_70%),radial-gradient(ellipse_50%_45%_at_10%_90%,rgba(21,118,214,0.45),transparent_75%)]',
  midnight:
    'bg-[radial-gradient(55%_60%_at_86%_55%,rgba(59,158,255,0.24),rgba(59,158,255,0)_70%),radial-gradient(45%_45%_at_8%_100%,rgba(59,158,255,0.12),rgba(59,158,255,0)_70%),linear-gradient(180deg,#272835_0%,#1f2030_60%,#1a1b25_100%)]',
};

/** The /mentoring hero background (midnight gradient + blue glows) for other
 *  dark bands that should match it, e.g. the QA Simulator portfolio section. */
export const MIDNIGHT_BAND_BG = TONE_GLOW.midnight;

// Elliptical bottom radius (50% wide, clamp tall): one smooth arc.
export const CURVED_HERO_CURVE = 'rounded-b-[50%_clamp(32px,6vw,96px)]';

interface CurvedHeroProps {
  tone: CurvedHeroTone;
  copy: React.ReactNode;
  visual: React.ReactNode;
  /** Extra background art inside the band, behind the content (e.g. a pixel mosaic). */
  decor?: React.ReactNode;
  /** Top padding of the band; clears the fixed header (and a banner, if any). */
  topPadding?: string;
  /** Opacity class of the big white Mentor.QA mark behind the visual (same
   *  place on every page, static); omit for no mark. */
  markOpacity?: string;
  /** The visual is decorative by default (hidden from screen readers); pass
   *  false when it carries a real image description. */
  visualDecorative?: boolean;
}

const CurvedHero: React.FC<CurvedHeroProps> = ({ tone, copy, visual, decor, topPadding = 'pt-24', markOpacity, visualDecorative = true }) => (
  <section className="relative bg-ld-canvas font-ld-sans">
    <div
      className={`relative overflow-hidden ${CURVED_HERO_CURVE} ${TONE_BG[tone]} ${topPadding} lg:min-h-[min(calc(100svh-40px),780px)] lg:flex lg:flex-col lg:justify-end`}
    >
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${TONE_GLOW[tone]}`} />
      {decor}
      <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-10 lg:gap-8">
        <div className="self-center lg:pb-14">{copy}</div>
        <div aria-hidden={visualDecorative || undefined} className="relative self-end">
          {/* The mark is placed in a box anchored to the band's bottom whose
              height follows the column width (the home photo's proportions),
              not the visual's height, so it lands in the same spot on every page. */}
          {markOpacity && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 aspect-[100/86.6] sm:aspect-[100/61.3] lg:aspect-[100/105.3]">
              <MentorMark
                className={`absolute left-1/2 lg:left-[57%] -translate-x-1/2 top-[-4%] lg:top-[-9%] w-[88%] lg:w-[110%] max-w-none h-auto text-white ${markOpacity}`}
              />
            </div>
          )}
          {visual}
        </div>
      </div>
    </div>
  </section>
);

/**
 * Small label above the hero headline: a duotone icon on a faint white disc +
 * text, no pill. Blue band: pass the icon's white tone (its blues would vanish)
 * and a brighter disc; midnight band: the blue icon reads fine.
 */
export const CurvedHeroEyebrow: React.FC<{
  icon: React.ReactNode;
  tone: CurvedHeroTone;
  className?: string;
  children: React.ReactNode;
}> = ({ icon, tone, className = '', children }) => (
  <p className={`m-0 inline-flex items-center gap-2.5 text-sm font-medium text-white ${className}`}>
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center w-8 h-8 rounded-full ${tone === 'blue' ? 'bg-white/20' : 'bg-white/10'}`}
    >
      {icon}
    </span>
    {children}
  </p>
);

export default CurvedHero;

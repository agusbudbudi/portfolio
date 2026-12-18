import React from 'react';
import { Bug } from 'lucide-react';
import { GLASS_SURFACE } from '../../../../components/common/glass';
import { GlassCareerIcon } from '../../../../components/illustration/GlassProgramIcons';
import CtaLink, { PRIMARY_CTA } from './CtaLink';
import HeroScreenMockup from './HeroScreenMockup';

// Landing hero (Design canvas "Landing Page" V5): promise on the left, a QA Course
// lesson on a laptop on the right. Two visuals, picked with /?hero=:
// - screen (default): flat MacBook screen, very large, cut off on the right
// - laptop: angled laptop photo with two glass chips (saved earlier version)
// and two backgrounds, picked with /?bg= (see HeroTone): blue (default) | light

// Frosted glass, no shadow: translucent white, blur + saturate what's behind.
const chip = 'absolute bg-white/55 backdrop-blur-xl backdrop-saturate-150 border border-white/80 ring-1 ring-ld-graphite/[0.06]';

// Chips lie in the plane of the laptop screen. The screen's corners in
// scripts/home/assets/laptop-blank.png are TL (69,230), TR (801,34), BL (224,741):
// unit vectors of its top edge (0.966, -0.259) and left edge (0.290, 0.957)
// become the chip's x and y axes. Update if the laptop photo changes.
const SCREEN_PLANE: React.CSSProperties = { transform: 'matrix(0.966, -0.259, 0.290, 0.957, 0, 0)' };

// Saved variant (?hero=laptop): angled laptop photo + two glass chips lying
// in the plane of its screen. The wrapper is the laptop's box, so the chips stay
// pinned to the laptop. lg: 50vw + 80px wide so it runs ~65px past the right
// edge; capped at 880px, and once capped the left margin pushes it right so it
// still bleeds off.
const LaptopVisual: React.FC = () => (
  <div className="relative w-[125%] sm:w-[92%] sm:ml-[14%] lg:ml-[max(0px,calc(50vw-800px))] lg:w-[min(calc(50vw+80px),880px)]">
    {/* built by scripts/home/compose-hero-laptop.mjs (re-run when the course page changes) */}
    <img
      src="/shared/img/home/hero-laptop-course.webp"
      srcSet="/shared/img/home/hero-laptop-course-1000.webp 1000w, /shared/img/home/hero-laptop-course.webp 1800w"
      sizes="(min-width: 1024px) min(calc(50vw + 80px), 880px), (min-width: 640px) 92vw, 125vw"
      alt="Halaman lesson QA Course Junior QA Ready di laptop"
      width={1800}
      height={1725}
      fetchPriority="high"
      className="relative block w-full h-auto"
    />

    {/* right: beside the lid (phones: above the laptop) */}
    <div
      style={SCREEN_PLANE}
      className={`${chip} right-[22%] top-0 -translate-y-1/2 sm:translate-y-0 sm:right-[8%] sm:top-[38%] lg:right-[20%] lg:top-[26%] rounded-full pl-4 pr-2 py-2 flex items-center gap-3`}
    >
      <strong className="text-sm font-semibold text-ld-graphite">Keputusan rilis</strong>
      <span className="bg-rose-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full">No-Go</span>
    </div>

    {/* bottom left: next to the keyboard */}
    <div
      style={SCREEN_PLANE}
      className={`${chip} left-0 sm:left-[2%] bottom-[16%] rounded-xl px-4 py-3 flex items-center gap-3 max-w-[260px]`}
    >
      <span className="w-10 h-10 shrink-0 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center" aria-hidden="true">
        <Bug size={20} />
      </span>
      <span className="flex flex-col leading-tight">
        <strong className="text-sm font-semibold text-ld-graphite">BUG-014 · High</strong>
        <span className="text-xs text-ld-slate mt-0.5">Service charge salah hitung</span>
      </span>
    </div>
  </div>
);

export type HeroVisual = 'screen' | 'laptop';
// blue (default): brand-blue gradient band with a curved bottom edge; the
// laptop hangs over the curve onto the white below.
// light: saved earlier version, white canvas with a soft blue glow (/?bg=light).
export type HeroTone = 'blue' | 'light';

const RevampHero: React.FC<{ visual?: HeroVisual; tone?: HeroTone }> = ({ visual = 'screen', tone = 'blue' }) => {
  const blue = tone === 'blue';
  return (
  <section className={`relative overflow-hidden bg-ld-canvas min-h-svh flex flex-col justify-center pt-24 pb-14 lg:pt-24 font-ld-sans ${blue ? 'lg:pb-32' : 'lg:pb-16'}`}>
    {blue ? (
      // Ends above the section bottom so the laptop overlaps the curve. The
      // elliptical bottom radius (50% wide, clamp tall) draws one smooth arc.
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-[16%] sm:bottom-[20%] lg:bottom-[clamp(20px,4vh,56px)] rounded-b-[50%_clamp(32px,6vw,96px)] bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_45%,#3b9eff_70%,#6fbaff_100%)]"
      >
        <div className="absolute inset-0 rounded-[inherit] bg-[radial-gradient(ellipse_60%_55%_at_85%_15%,rgba(255,255,255,0.22),transparent_70%),radial-gradient(ellipse_50%_45%_at_10%_90%,rgba(21,118,214,0.45),transparent_75%)]" />
      </div>
    ) : (
      // soft brand-blue glow rising from the bottom edge, so the hero visibly
      // ends before the white-centred section below
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_75%_100%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]" />
    )}
    <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 lg:gap-8 items-center">
      {/* centred below lg, left-aligned beside the laptop on desktop */}
      <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none">
        {/* eyebrow: plain icon + text, no pill. On blue the duotone icon sits on a
            faint white disc, drawn in white (tone="white"): its blues would vanish into the band. */}
        <p className={`m-0 -mb-1 inline-flex items-center gap-2.5 text-sm font-medium ${blue ? 'text-white' : 'text-ld-graphite'}`}>
          <span aria-hidden="true" className={`flex shrink-0 items-center justify-center ${blue ? 'w-8 h-8 rounded-full bg-white/20' : ''}`}>
            <GlassCareerIcon size={blue ? 20 : 24} tone={blue ? 'white' : 'blue'} />
          </span>
          Platform karier QA Engineer
        </p>
        <h1 className={`m-0 font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-balance ${blue ? 'text-white' : 'text-ld-graphite'}`}>
          Belajar, praktik, dan siap kerja sebagai <span className={blue ? 'text-ld-lavender' : 'text-ld-violet'}>QA Engineer</span>
        </h1>
        <p className={`m-0 text-base sm:text-lg leading-relaxed max-w-[560px] ${blue ? 'text-white/85' : 'text-ld-slate'}`}>
          Satu tempat untuk seluruh perjalananmu: belajar terarah di QA Course, simulasi kerja QA dengan project nyata,
          portfolio yang bisa dikirim ke recruiter, dan mentoring 1-on-1 bareng praktisi.
        </p>
        <div className="w-full flex flex-col sm:w-auto sm:flex-row gap-3">
          <CtaLink to={PRIMARY_CTA.to} tone={blue ? 'light' : 'blue'} size="lg" className={blue ? '!text-ld-violet' : ''}>{PRIMARY_CTA.label}</CtaLink>
          <CtaLink to="/qa-simulator" tone={blue ? 'outlineLight' : 'ghost'} size="lg">Coba QA Simulator</CtaLink>
        </div>
        <div className="flex items-center gap-3 mt-2">
          {/* glass ring around the photo, same surface as the eyebrow */}
          <span className={`${GLASS_SURFACE} relative shrink-0 rounded-full p-[3px]`}>
            <img
              src="/personal-portfolio/img/profile/profile-agus.webp"
              alt="Agus Budiman"
              width={44}
              height={44}
              className="relative block w-11 h-11 rounded-full object-cover object-top"
            />
          </span>
          <div className="flex flex-col text-left text-sm leading-snug">
            <span className={`font-semibold ${blue ? 'text-white' : 'text-ld-graphite'}`}>Dibuat oleh Agus Budiman</span>
            <span className={blue ? 'text-white/75' : 'text-ld-slate'}>QA Engineer 6+ tahun · Fithub, Diricare, Pegipegi, Traveloka</span>
          </div>
        </div>
      </div>

      {visual === 'screen' ? <HeroScreenMockup /> : <LaptopVisual />}
    </div>
  </section>
  );
};

export default RevampHero;

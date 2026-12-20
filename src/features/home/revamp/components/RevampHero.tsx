import React from 'react';
import { GLASS_SURFACE } from '../../../../components/common/glass';
import { GlassCareerIcon } from '../../../../components/illustration/GlassProgramIcons';
import CtaLink, { PRIMARY_CTA } from './CtaLink';
import HeroScreenMockup from './HeroScreenMockup';

// Landing hero (Design canvas "Landing Page" V5): promise on the left, a QA Course
// lesson on a flat MacBook screen on the right (HeroScreenMockup), on a
// brand-blue gradient band with a curved bottom edge; the screen hangs over
// the curve onto the white below.

const RevampHero: React.FC = () => (
  <section className="relative overflow-hidden bg-ld-canvas min-h-svh flex flex-col justify-center pt-24 pb-14 lg:pt-24 font-ld-sans lg:pb-32">
    {/* Ends above the section bottom so the screen overlaps the curve. The
        elliptical bottom radius (50% wide, clamp tall) draws one smooth arc. */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 bottom-[16%] sm:bottom-[20%] lg:bottom-[clamp(20px,4vh,56px)] rounded-b-[50%_clamp(32px,6vw,96px)] bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_45%,#3b9eff_70%,#6fbaff_100%)]"
    >
      <div className="absolute inset-0 rounded-[inherit] bg-[radial-gradient(ellipse_60%_55%_at_85%_15%,rgba(255,255,255,0.22),transparent_70%),radial-gradient(ellipse_50%_45%_at_10%_90%,rgba(21,118,214,0.45),transparent_75%)]" />
    </div>
    <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 lg:gap-8 items-center">
      {/* centred below lg, left-aligned beside the screen on desktop */}
      <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none">
        {/* eyebrow: plain icon + text, no pill. The duotone icon sits on a faint
            white disc, drawn in white (tone="white"): its blues would vanish into the band. */}
        <p className="m-0 -mb-1 inline-flex items-center gap-2.5 text-sm font-medium text-white">
          <span aria-hidden="true" className="flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-white/20">
            <GlassCareerIcon size={20} tone="white" />
          </span>
          Platform karier QA Engineer
        </p>
        <h1 className="m-0 font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-balance text-white">
          Belajar, praktik, dan siap kerja sebagai <span className="text-ld-lavender">QA Engineer</span>
        </h1>
        <p className="m-0 text-base sm:text-lg leading-relaxed max-w-[560px] text-white/85">
          Satu tempat untuk seluruh perjalananmu: belajar terarah di QA Course, simulasi kerja QA dengan project nyata,
          portfolio yang bisa dikirim ke recruiter, dan mentoring 1-on-1 bareng praktisi.
        </p>
        <div className="w-full flex flex-col sm:w-auto sm:flex-row gap-3">
          <CtaLink to={PRIMARY_CTA.to} tone="light" size="lg" className="!text-ld-violet">{PRIMARY_CTA.label}</CtaLink>
          <CtaLink to="/qa-simulator" tone="outlineLight" size="lg">Coba QA Simulator</CtaLink>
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
            <span className="font-semibold text-white">Dibuat oleh Agus Budiman</span>
            <span className="text-white/75">QA Engineer 6+ tahun · Fithub, Diricare, Pegipegi, Traveloka</span>
          </div>
        </div>
      </div>

      <HeroScreenMockup />
    </div>
  </section>
);

export default RevampHero;

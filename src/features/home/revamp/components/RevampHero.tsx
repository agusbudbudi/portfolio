import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { GLASS_SURFACE } from '../../../../components/common/glass';
import { GlassCareerIcon } from '../../../../components/illustration/GlassProgramIcons';
import CtaLink, { PRIMARY_CTA } from './CtaLink';
import HeroScreenMockup from './HeroScreenMockup';
import CurvedHero, { CURVED_HERO_CURVE, CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';

// Landing hero (Design canvas "Landing Page" V5): promise on the left, a visual
// on the right, on a brand-blue gradient band with a curved bottom edge.
// Two visuals while we compare them:
// - photo (default): the /kerjasama team cut-out standing on the band's bottom
//   edge, clipped by the same curve.
// - laptop (`?hero=laptop`): a QA Course lesson on a flat MacBook screen
//   (HeroScreenMockup) hanging over the curve onto the white below.

const BAND_GRADIENT = 'bg-[linear-gradient(160deg,#1576d6_0%,#2590ff_45%,#3b9eff_70%,#6fbaff_100%)]';
const BAND_GLOW =
  'bg-[radial-gradient(ellipse_60%_55%_at_85%_15%,rgba(255,255,255,0.22),transparent_70%),radial-gradient(ellipse_50%_45%_at_10%_90%,rgba(21,118,214,0.45),transparent_75%)]';
const BAND_CURVE = CURVED_HERO_CURVE;

const HERO_PHOTO = '/kerjasama/img/hero.webp';

// centred below lg, left-aligned beside the visual on desktop
const HeroCopy: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none ${className}`}>
    <CurvedHeroEyebrow tone="blue" className="-mb-1" icon={<GlassCareerIcon size={20} tone="white" />}>
      Platform karier QA Engineer
    </CurvedHeroEyebrow>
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
);

const LaptopHero: React.FC = () => (
  <section className="relative overflow-hidden bg-ld-canvas min-h-svh flex flex-col justify-center pt-24 pb-14 lg:pt-24 font-ld-sans lg:pb-32">
    {/* Ends above the section bottom so the screen overlaps the curve. */}
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 bottom-[16%] sm:bottom-[20%] lg:bottom-[clamp(20px,4vh,56px)] ${BAND_CURVE} ${BAND_GRADIENT}`}
    >
      <div className={`absolute inset-0 rounded-[inherit] ${BAND_GLOW}`} />
    </div>
    <div className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 lg:gap-8 items-center">
      <HeroCopy />
      <HeroScreenMockup />
    </div>
  </section>
);

// Curved band (CurvedHero, shared with /mentoring): the photo stands on its
// bottom edge, so the curve cuts through the people exactly where the band ends.
const PhotoHero: React.FC = () => (
  <CurvedHero
    tone="blue"
    markOpacity="opacity-[0.09]"
    copy={<HeroCopy />}
    visual={
      <>
        {/* soft white halo behind the group, lifts the dark clothes off the blue */}
        <div className="pointer-events-none absolute inset-x-[5%] top-[10%] bottom-0 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.35),transparent)] blur-2xl" />
        <img
          src={HERO_PHOTO}
          alt=""
          width={1400}
          height={933}
          // LCP candidate: static on purpose (an entrance animation delays LCP).
          fetchPriority="high"
          decoding="async"
          className="relative block h-auto w-[130%] max-w-none -ml-[15%] sm:w-[92%] sm:ml-auto sm:mx-auto lg:w-[158%] lg:ml-[-22%]"
        />
      </>
    }
  />
);

const RevampHero: React.FC = () => {
  const [params] = useSearchParams();
  return params.get('hero') === 'laptop' ? <LaptopHero /> : <PhotoHero />;
};

export default RevampHero;

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ProgramIcon } from './ProgramGlyph';
import { scrollToId } from '../lib/scroll';
import { track } from '../../../../lib/analytics';
import CurvedHero, { CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';
import { GlassCareerIcon } from '../../../../components/illustration/GlassProgramIcons';

// /career-path hero: same CurvedHero layout as home (RevampHero PhotoHero) in the
// dark midnight tone of /mentoring and /kerjasama: copy on the left, the
// two-practitioner cut-out standing on the curved band's bottom edge, faint
// Mentor.QA mark behind it. Two decorative program cards float over the photo.
// Learn / Practice / Build / Grow live in the rail under the hero (ValueRail).
// The onboarding strip is hidden on this path (BANNER_HIDDEN_PATHS), so the
// default top padding is enough.

const HERO_PHOTO = '/shared/img/journey/hero.webp';
// Keep in line with api/_lib/pageImages.ts (bot HTML for Google Images).
const HERO_ALT = 'Dua praktisi QA: satu memegang laptop, satu berdiri dengan tangan bersilang';

/** Decorative program card pinned over the hero photo (not clickable). */
const FloatingCard: React.FC<{ className: string; children: React.ReactNode }> = ({ className, children }) => (
  <div
    aria-hidden="true"
    className={`absolute rounded-xl border border-white/60 bg-white/95 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)] ${className}`}
  >
    {children}
  </div>
);

const HeroCopy: React.FC = () => (
  <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none">
    <CurvedHeroEyebrow tone="midnight" className="-mb-1" icon={<GlassCareerIcon size={20} />}>
      Your QA career partner
    </CurvedHeroEyebrow>
    <h1 className="m-0 font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-balance text-white">
      Level Up Karier <span className="whitespace-nowrap">QA-mu,</span>{' '}
      <span className="text-ld-violet">Mulai dari Sini.</span>
    </h1>
    <p className="m-0 text-base sm:text-lg leading-relaxed max-w-[560px] text-white/70">
      Satu ekosistem untuk belajar, praktik, bangun portfolio, dan berkembang di dunia Quality Assurance.
    </p>
    <div className="w-full flex flex-col sm:w-auto sm:flex-row gap-3">
      <button
        type="button"
        onClick={() => { track('hero_cta_click', { cta: 'free_career_consultation' }); scrollToId('quiz'); }}
        className="group inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-ld-violet px-6 py-3 text-base font-medium text-white transition-colors hover:bg-[#1f87e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Find Your QA Journey
        <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
      </button>
      <a
        href="#ecosystem"
        onClick={(e) => { e.preventDefault(); track('hero_cta_click', { cta: 'explore_programs' }); scrollToId('ecosystem'); }}
        className="inline-flex items-center justify-center rounded-lg border border-white/40 px-6 py-3 text-base font-medium text-white no-underline transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Explore Program
      </a>
    </div>
  </div>
);

const NewHomeHero: React.FC = () => (
  <CurvedHero
    tone="midnight"
    markOpacity="opacity-[0.04]"
    copy={<HeroCopy />}
    // the photo has a real alt (also in api/_lib/pageImages.ts), not decorative
    visualDecorative={false}
    visual={
      <div className="relative mx-auto w-[96%] max-w-[540px] sm:w-[78%] lg:w-[116%] lg:max-w-none lg:-ml-[8%]">
        {/* soft blue glow behind the pair, lifts the dark jacket off the midnight band */}
        <div className="pointer-events-none absolute inset-x-[5%] top-[12%] bottom-0 rounded-full bg-[radial-gradient(closest-side,rgba(59,158,255,0.35),transparent)] blur-2xl" />
        <img
          src={HERO_PHOTO}
          alt={HERO_ALT}
          width={1000}
          height={1000}
          // LCP candidate: static on purpose (an entrance animation delays LCP).
          fetchPriority="high"
          decoding="async"
          className="relative z-[1] block h-auto w-full -scale-x-100"
        />
        {/* Illustrative progress, not the visitor's own. */}
        {/* tucked behind the woman's hijab (photo is mirrored: she stands on the
            right): z-0 under the photo (z-[1]), which covers the overlap */}
        <FloatingCard className="z-0 -top-3 -right-1 w-[168px] p-3 sm:-top-6 sm:w-[196px] lg:top-[3%] lg:right-[2%]">
          <span className="flex items-center gap-2.5">
            <ProgramIcon id="course" size={36} />
            <span>
              <span className="block text-[13px] font-semibold leading-tight text-ld-onyx">QA Course</span>
              <span className="block text-[11px] leading-tight text-ld-slate">Junior QA Ready</span>
            </span>
          </span>
          <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-ld-frost">
            <span className="block h-full w-3/4 rounded-full bg-ld-violet" />
          </span>
          <span className="mt-1.5 flex justify-between text-[11px] leading-tight text-ld-slate">
            Learning progress <span className="font-semibold text-ld-violet">75%</span>
          </span>
        </FloatingCard>
        <FloatingCard className="z-[2] bottom-[14%] -left-1 flex items-center gap-2.5 py-2 pl-2 pr-4 lg:left-[-6%]">
          <ProgramIcon id="mentoring" size={36} />
          <span>
            <span className="block text-[13px] font-semibold leading-tight text-ld-onyx">QA Mentoring</span>
            <span className="block text-[11px] leading-tight text-ld-slate">1-on-1 career guidance</span>
          </span>
        </FloatingCard>
      </div>
    }
  />
);

export default NewHomeHero;

import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { SessionCallIcon } from '../../../../components/illustration/ProductIcons';
import HeroStageBackdrop, { type StageBackdropVariant } from './HeroStageBackdrop';

// /mentoring hero, layout "stage": poster-like split. Left: big headline that
// rises in word by word, sub, CTAs. Right: two learner cut-outs on a
// tall brand-blue arch that sits flush on the hero's bottom edge, with two thin
// editorial annotations (topics, what a session is). No mock UI.
// Background (midnight gradient, glows, pixel mosaics) same as the other layouts.

// Two learner cut-outs (same art family as the For Whom section): he holds his
// CV behind on the left, she points at her laptop in front on the right. The mentor's own cut-out is
// /personal-portfolio/img/profile/hero-agus.webp (460px).
const CUTOUT_LEFT = '/mentoring/img/for-whom/interview.webp';
const CUTOUT_RIGHT = '/mentoring/img/for-whom/upskill.webp';
const EASE = [0.16, 1, 0.3, 1] as const;

// Shape behind the two cut-outs, see HeroStageBackdrop for the options.
const STAGE_BACKDROP: StageBackdropVariant = 'blocks-sm';

const HEADLINE: { text: string; accent?: boolean }[][] = [
  [{ text: 'Jadi' }, { text: 'QA' }, { text: 'Engineer,' }],
  [{ text: 'dibimbing' }, { text: 'praktisi', accent: true }],
  [{ text: 'langsung.', accent: true }],
];

const word = (i: number): Variants => ({
  hidden: { y: '110%' },
  show: { y: '0%', transition: { duration: 0.8, ease: EASE, delay: 0.1 + i * 0.06 } },
});
const fade = (delay: number, y = 16): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay } },
});

const HeroSectionStage: React.FC = () => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;
  let wordIndex = 0;

  // Desktop: the hero fills the first view minus the FactRail under it (~124px),
  // so the rail sits exactly on the fold; capped so very tall screens don't get
  // a huge gap. Extra height goes above the content (the stage stays flush).
  return (
    <section className="relative overflow-hidden bg-ld-midnight pt-28 font-ld-sans lg:flex lg:flex-col lg:justify-end lg:min-h-[min(calc(100svh-124px),780px)]">
      {/* Same background as the other hero layouts, minus the bottom-right mosaic
          (it sat behind the stage) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: [
            'radial-gradient(55% 60% at 86% 55%, rgba(59,158,255,0.24), rgba(59,158,255,0) 70%)',
            'radial-gradient(45% 45% at 8% 100%, rgba(59,158,255,0.12), rgba(59,158,255,0) 70%)',
            'linear-gradient(180deg, #272835 0%, #1f2030 60%, #1a1b25 100%)',
          ].join(', '),
        }}
      />
      <PixelMosaic
        variant="white"
        className="absolute top-20 left-4 sm:left-8 lg:top-24 lg:left-10 opacity-30"
        style={{ width: 'min(62vw, 640px)', transform: 'scaleX(-1)' }}
      />

      <motion.div
        className="relative w-full max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 lg:gap-8"
        initial={reduce ? 'show' : 'hidden'}
        animate="show"
      >
        {/* Copy */}
        <div className="lg:col-span-7 self-center pb-12 lg:pb-20">
          <h1 className="font-semibold text-[44px] sm:text-[64px] lg:text-[76px] leading-[1.02] tracking-[-0.045em] text-white mb-7">
            {HEADLINE.map((row, r) => (
              <span key={r} className="block">
                {row.map((w) => {
                  const i = wordIndex++;
                  return (
                    <span key={w.text} className="inline-block overflow-hidden align-bottom pb-[0.06em] mr-[0.22em] last:mr-0">
                      <motion.span variants={word(i)} className={`inline-block ${w.accent ? 'text-ld-violet' : ''}`}>
                        {w.text}
                      </motion.span>
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>

          <motion.p
            variants={fade(0.55)}
            className="text-base sm:text-lg text-white/70 leading-relaxed max-w-[34rem] mb-9 tracking-[-0.01em]"
          >
            Mentoring 1-on-1 langsung dengan QA Engineer berpengalaman 6+ tahun.
            Dari fundamental testing hingga otomatisasi Cypress, belajar dari kasus nyata industri.
          </motion.p>

          <motion.div variants={fade(0.7)} className="flex flex-col sm:flex-row gap-3">
            <Link
              to="/mentoring/booking"
              className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-ld-violet text-white text-[15px] font-semibold rounded-lg no-underline hover:bg-[#1f87e6] active:scale-[0.98] transition"
            >
              Booking Sekarang
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 border border-white/40 text-white text-[15px] font-medium rounded-lg no-underline hover:bg-white/10 hover:border-white active:scale-[0.98] transition"
            >
              Cara Kerja
            </a>
          </motion.div>
        </div>

        {/* Stage: backdrop + two cut-outs, flush on the hero's bottom edge.
            Fixed 560:600 box positioned in %, wider than the column on desktop
            (centered on it) and scaled down on smaller screens. */}
        <div aria-hidden="true" className="lg:col-span-5 self-end relative">
          <div className="relative left-1/2 -translate-x-1/2 w-[390px] sm:w-[480px] lg:w-[530px] aspect-[560/600]">
            <HeroStageBackdrop variant={STAGE_BACKDROP} />

            {/* He stands behind on the left, she is in front on the right */}
            <motion.img
              variants={fade(0.35, 40)}
              src={CUTOUT_LEFT}
              alt=""
              width={900}
              height={900}
              className="absolute bottom-0 -left-[26.1%] w-[98.6%] max-w-none h-auto"
            />
            <motion.img
              variants={fade(0.5, 40)}
              src={CUTOUT_RIGHT}
              alt=""
              width={900}
              height={900}
              fetchPriority="high"
              className="absolute bottom-0 left-[20.9%] w-[94.1%] max-w-none h-auto"
            />

            {/* Session card: white, floating just under her laptop */}
            <motion.div variants={fade(1.1, 12)} className="hidden lg:block absolute left-[70%] top-[82%]">
              <div
                className="flex items-center gap-3 rounded-xl bg-white pl-2.5 pr-4 py-2.5 shadow-[0_20px_40px_-16px_rgba(13,20,40,0.55)]"
              >
                <SessionCallIcon size={40} className="shrink-0" />
                <span>
                  <span className="block text-sm font-semibold text-ld-onyx leading-tight">1-on-1</span>
                  <span className="block mt-0.5 text-xs text-ld-slate leading-tight whitespace-nowrap">{minutes} menit per sesi</span>
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSectionStage;

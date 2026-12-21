import React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import { SessionCallIcon } from '../../../../components/illustration/ProductIcons';
import CurvedHero, { CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';
import { GlassMentoringIcon } from '../../../../components/illustration/GlassProgramIcons';
import HeroStageBackdrop, { type StageBackdropVariant } from './HeroStageBackdrop';

// /mentoring hero, layout "stage": poster-like split. Left: big headline that
// paints at once (LCP), sub, CTAs. Right: two learner cut-outs on a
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
// Comparing: the Mentor.QA mark (default) vs the earlier pixel blocks
// (`?backdrop=pixel`).
const STAGE_BACKDROP: StageBackdropVariant = 'logo';
const STAGE_BACKDROP_PREVIOUS: StageBackdropVariant = 'blocks-sm';

const HEADLINE: { text: string; accent?: boolean }[][] = [
  [{ text: 'Jadi' }, { text: 'QA' }, { text: 'Engineer,' }],
  [{ text: 'dibimbing' }, { text: 'praktisi', accent: true }],
  [{ text: 'langsung.', accent: true }],
];

const fade = (delay: number, y = 16): Variants => ({
  hidden: { opacity: 0, y },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay } },
});

const HeroSectionStage: React.FC = () => {
  const reduce = !!useReducedMotion();
  const { config } = useConfig();
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;
  const [params] = useSearchParams();
  const backdrop = params.get('backdrop') === 'pixel' ? STAGE_BACKDROP_PREVIOUS : STAGE_BACKDROP;

  // Same structure as the home hero (CurvedHero): a curved band, copy centred on
  // the left, the stage flush on the band's bottom edge (the curve clips it).
  // Midnight tone.
  const motionProps = { initial: reduce ? 'show' : 'hidden', animate: 'show' } as const;
  return (
    <CurvedHero
      tone="midnight"
      topPadding="pt-28"
      markOpacity={backdrop === 'logo' ? 'opacity-[0.04]' : undefined}
      copy={
        <motion.div {...motionProps}>
          <CurvedHeroEyebrow tone="midnight" className="mb-5" icon={<GlassMentoringIcon size={20} />}>
            Mentoring 1-on-1 bareng praktisi
          </CurvedHeroEyebrow>
          <h1 className="font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-white mb-7">
            {HEADLINE.map((row, r) => (
              <span key={r} className="block">
                {row.map((w) => (
                  <span key={w.text} className={`inline-block mr-[0.22em] last:mr-0 ${w.accent ? 'text-ld-violet' : ''}`}>
                    {w.text}
                  </span>
                ))}
              </span>
            ))}
          </h1>

          <motion.p
            variants={fade(0.1)}
            className="text-base sm:text-lg text-white/70 leading-relaxed max-w-[34rem] mb-9 tracking-[-0.01em]"
          >
            Mentoring 1-on-1 langsung dengan QA Engineer berpengalaman 6+ tahun.
            Dari fundamental testing hingga otomatisasi Cypress, belajar dari kasus nyata industri.
          </motion.p>

          <motion.div variants={fade(0.2)} className="flex flex-col sm:flex-row gap-3">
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
        </motion.div>
      }
      visual={
        <motion.div {...motionProps}>
          <div className="relative left-1/2 -translate-x-1/2 lg:ml-10 w-[390px] sm:w-[480px] lg:w-[610px] aspect-[560/600]">
            {/* 'logo' = the Mentor.QA mark, drawn by CurvedHero (same place as home) */}
            {backdrop !== 'logo' && <HeroStageBackdrop variant={backdrop} />}

            {/* He stands behind on the left, she is in front on the right. Static on
                purpose: they are the LCP element, and any entrance animation
                (fade or rise) pushes LCP back. */}
            <img
              src={CUTOUT_LEFT}
              alt=""
              width={900}
              height={900}
              // The larger photo is the page's LCP element; it is also
              // preloaded by a Link header on /mentoring (vercel.json).
              fetchPriority="high"
              className="absolute bottom-0 -left-[26.1%] w-[98.6%] max-w-none h-auto"
            />
            <img
              src={CUTOUT_RIGHT}
              alt=""
              width={900}
              height={900}
              className="absolute bottom-0 left-[20.9%] w-[94.1%] max-w-none h-auto"
            />

            {/* Session card: white, floating just under her laptop */}
            <motion.div variants={fade(1.1, 12)} className="hidden lg:block absolute left-[68%] top-[74%]">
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
        </motion.div>
      }
    />
  );
};

export default HeroSectionStage;

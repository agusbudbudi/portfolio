import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, FlaskConical, PartyPopper } from 'lucide-react';
import CurvedHero, { CurvedHeroEyebrow } from '../../../../components/common/CurvedHero';
import { GlassCourseIcon } from '../../../../components/illustration/GlassProgramIcons';
import CtaLink, { PRIMARY_CTA } from '../../../home/revamp/components/CtaLink';
import { useBannerEligible } from '../../../onboarding/bannerEligibility';
import { trackCourseLandingCta } from './landingAnalytics';
import { QaCourseIcon } from '../../../../components/illustration/ProductIcons';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { useLearnerCourses } from '../../hooks/useLearnerCourses';
import { pickHeroCourse } from '../../lib/heroCourse';

// Signed-in learner's card under the fact rail (pickHeroCourse): "Lanjutkan
// belajar" for a course in progress, which always wins, else a graduation
// card for a finished course. Nothing for guests or before lesson 1 is done.
// Layout: course thumbnail, then title + the next step + a green progress
// bar, then the action (full width on phones).

// border colour is added per card (Frost, or Emerald for the graduation card)
const CARD = 'rounded-2xl border bg-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4 md:gap-6';
const BUTTON = 'group inline-flex w-full md:w-auto shrink-0 items-center justify-center gap-2 px-6 py-3 rounded-lg text-white text-[15px] font-medium no-underline transition-colors';

const ProgressBar: React.FC<{ percent: number; label: string }> = ({ percent, label }) => (
  <div
    className="h-1.5 flex-1 rounded-full bg-ld-frost overflow-hidden"
    role="progressbar"
    aria-label={label}
    aria-valuenow={percent}
    aria-valuemin={0}
    aria-valuemax={100}
  >
    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
  </div>
);

// 16:9 course thumbnail, or the QA Course icon on a tile when there is none.
const Thumb: React.FC<{ url?: string; title: string }> = ({ url, title }) => (
  <div className="w-24 sm:w-36 shrink-0 aspect-video rounded-lg overflow-hidden bg-ld-lilac flex items-center justify-center">
    {url ? <img src={url} alt={`Thumbnail ${title}`} className="w-full h-full object-cover" loading="lazy" /> : <QaCourseIcon size={36} />}
  </div>
);

// Remembers on this browser whether the last visit had a learner card, so the
// next visit can hold its place while the (slow) progress loads instead of
// pushing the page down when it pops in. Per-viewer convenience only.
const HAS_CARD_KEY = 'qa-course-landing-learner-card';
function readHasCard(): boolean {
  try { return localStorage.getItem(HAS_CARD_KEY) === '1'; } catch { return false; }
}
function writeHasCard(on: boolean) {
  try { if (on) localStorage.setItem(HAS_CARD_KEY, '1'); else localStorage.removeItem(HAS_CARD_KEY); } catch { /* storage blocked */ }
}

/** The signed-in learner's featured course (pickHeroCourse); `loading` while their progress loads. */
function useHeroCourse() {
  const token = useAdminAuthStore((s) => s.token);
  const { rows } = useLearnerCourses(token);
  const hero = token && rows ? pickHeroCourse(rows) : null;
  const loading = Boolean(token) && rows === null;
  useEffect(() => { if (token && rows) writeHasCard(Boolean(hero)); }, [token, rows, hero]);
  return { hero, loading };
}

// Same outer size as the in-progress card at each breakpoint.
const LearnerCardPlaceholder: React.FC = () => (
  <div className="mt-8" aria-hidden="true">
    <div className={`${CARD} border-ld-frost animate-pulse motion-reduce:animate-none`}>
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-24 sm:w-36 shrink-0 aspect-video rounded-lg bg-ld-cloud" />
        <div className="flex-1 flex flex-col gap-2">
          <span className="h-3 w-32 rounded bg-ld-frost" />
          <span className="h-5 w-48 max-w-full rounded bg-ld-cloud" />
          <span className="h-4 w-64 max-w-full rounded bg-ld-cloud" />
        </div>
      </div>
      <span className="h-1.5 md:w-[220px] rounded-full bg-ld-frost" />
      <span className="h-12 md:w-[140px] rounded-lg bg-ld-cloud" />
    </div>
  </div>
);

const LearnerCourseCard: React.FC = () => {
  const { hero, loading } = useHeroCourse();
  // hold the card's place only when this browser saw one last time
  const [expectCard] = useState(readHasCard);
  if (!hero) return loading && expectCard ? <LearnerCardPlaceholder /> : null;
  const { course, completion } = hero;

  if (hero.kind === 'in-progress') {
    const { target } = hero;
    const NextIcon = target.kind === 'mission' ? FlaskConical : BookOpen;
    return (
      <div className="mt-8">
        <div className={`${CARD} border-ld-frost`}>
          {/* grid: phones put the next lesson on its own row under the
              thumbnail (from its left edge); sm+ keeps it beside, under the title */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 sm:gap-y-1.5 items-center flex-1 min-w-0">
            <div className="sm:row-span-2">
              <Thumb url={course.thumbnailUrl} title={course.title} />
            </div>
            <div className="min-w-0 sm:self-end">
              <p className="m-0 text-xs font-semibold uppercase tracking-widest text-ld-violet">Lanjutkan belajar</p>
              <p className="m-0 mt-1 text-[17px] font-semibold text-ld-graphite leading-snug truncate">{course.title}</p>
            </div>
            <p className="col-span-2 sm:col-span-1 sm:col-start-2 sm:self-start m-0 flex flex-wrap sm:flex-nowrap items-center gap-x-2 gap-y-1 text-sm text-ld-slate min-w-0">
                {/* a pill, not "Berikutnya:", since mission titles already start with "Misi:" */}
                <span className="shrink-0 inline-flex items-center gap-1 rounded-md bg-ld-cloud px-1.5 py-0.5 text-[11px] font-semibold text-ld-slate">
                  <NextIcon size={12} aria-hidden="true" /> Berikutnya
                </span>
                {/* phones: wraps under the pill; sm+: one truncated line */}
                <span className="min-w-0 sm:truncate">
                  <span className="text-ld-graphite">{target.title}</span>
                  <span className="hidden sm:inline text-ld-steel"> · {target.meta}</span>
                </span>
            </p>
          </div>
          <div className="flex items-center gap-3 md:w-[220px] shrink-0">
            <ProgressBar percent={completion.percent} label={`Progress ${course.title}`} />
            <span className="text-xs text-ld-slate tabular-nums whitespace-nowrap">
              <span className="font-semibold text-ld-graphite">{completion.percent}%</span> · {completion.done}/{completion.total}
            </span>
          </div>
          <Link to={target.href} onClick={() => trackCourseLandingCta('learner_card', 'continue_learning')} className={`${BUTTON} bg-ld-violet hover:bg-[#1f87e6]`}>
            Lanjutkan <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <div className={`${CARD} border-emerald-200`}>
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <Thumb url={course.thumbnailUrl} title={course.title} />
          <div className="flex-1 min-w-0">
            <p className="m-0 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-700">
              <PartyPopper size={13} aria-hidden="true" /> Kamu sudah lulus
            </p>
            <p className="m-0 mt-1 text-[17px] font-semibold text-ld-graphite leading-snug truncate">{course.title}</p>
            <p className="m-0 mt-1 text-sm text-ld-slate">{completion.total} lesson selesai. Sertifikat dan portfolio-mu ada di halaman kelulusan.</p>
          </div>
        </div>
        <div className="flex flex-col-reverse md:flex-row md:items-center gap-2.5 md:gap-3 shrink-0">
          {hero.otherCourses > 0 && (
            <a
              href="#course"
              onClick={() => trackCourseLandingCta('learner_card', 'next_course')}
              className="inline-flex w-full md:w-auto items-center justify-center px-5 py-3 rounded-lg border border-ld-ash bg-white text-ld-graphite text-[15px] font-medium no-underline hover:border-ld-steel transition-colors"
            >
              Pilih course berikutnya
            </a>
          )}
          <Link to={`/courses/${course.slug}/selesai`} onClick={() => trackCourseLandingCta('learner_card', 'graduation')} className={`${BUTTON} bg-emerald-600 hover:bg-emerald-700`}>
            Lihat hasil kelulusan <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

// Same look as the home and /qa-simulator heroes (CurvedHero, blue): copy on
// the left, the cut-out (learner at a laptop, Mentor.QA lanyard and mug)
// standing on the curved band's bottom edge. Photo: 1536x1024 RGBA cut-out,
// trimmed to its content, Lanczos 2x + light unsharp, then
// cwebp -q 88 -alpha_q 100 -sharp_yuv at 1600 and 3000 wide. The signed-in learner's card sits
// right under the band (CourseLearnerStrip).

const HERO_PHOTO = '/qa-course/img/hero-1600.webp';
const HERO_PHOTO_2X = '/qa-course/img/hero-3000.webp';
// Keep in line with api/_lib/pageImages.ts (bot HTML for Google Images).
const HERO_ALT = 'Peserta QA Course tersenyum sambil belajar di laptop, dengan lanyard dan mug Mentor.QA';

// All-white duotone so the mortarboard reads on the blue band.
const WHITE_HUE = { from: '#ffffff', to: '#ffffff', light: '#ffffff' };

// Friction removers under the CTAs; each one is also answered in the FAQ.
const ASSURANCES = ['Lesson pertama tanpa login', 'Gratis', 'Sertifikat terverifikasi'];

// A learner with a course in progress gets "Lanjutkan belajar" (straight to
// their next lesson) as the main button; everyone else the site-wide first step.
const HeroPrimaryCta: React.FC = () => {
  const { hero } = useHeroCourse();
  if (hero?.kind === 'in-progress') {
    return (
      <CtaLink to={hero.target.href} tone="light" size="lg" className="!text-ld-violet" onClick={() => trackCourseLandingCta('hero', 'continue_learning')}>
        Lanjutkan belajar
      </CtaLink>
    );
  }
  return (
    <CtaLink to={PRIMARY_CTA.to} tone="light" size="lg" className="!text-ld-violet" onClick={() => trackCourseLandingCta('hero', 'first_course')}>{PRIMARY_CTA.label}</CtaLink>
  );
};

const HeroCopy: React.FC = () => (
  <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-6 animate-fade-in motion-reduce:animate-none">
    <CurvedHeroEyebrow tone="blue" className="-mb-1" icon={<GlassCourseIcon size={20} hue={WHITE_HUE} />}>
      {/* short on phones, where the long label wrapped beside the icon */}
      <span className="sm:hidden">QA Course · Gratis untuk pemula</span>
      <span className="hidden sm:inline">QA Course · Gratis untuk pemula &amp; fresh graduate</span>
    </CurvedHeroEyebrow>
    <h1 className="m-0 font-semibold text-[36px] sm:text-[52px] lg:text-[clamp(44px,4vw,58px)] leading-[1.06] tracking-[-0.025em] text-balance text-white">
      Course QA Engineer <span className="text-ld-lavender">yang lulusannya bawa portfolio</span>
    </h1>
    <p className="m-0 text-base sm:text-lg leading-relaxed max-w-[560px] text-white/85">
      Jalur belajar software testing dari artikel singkat dan misi QA Simulator. Hasilnya test case, bug report,
      dan analisis PRD yang bisa kamu kirim ke recruiter.
    </p>
    <div className="w-full flex flex-col sm:w-auto sm:flex-row gap-3">
      <HeroPrimaryCta />
      {/* same-page anchor: a plain <a>, styled like CtaLink outlineLight */}
      <a
        href="#course"
        onClick={() => trackCourseLandingCta('hero', 'all_courses')}
        className="inline-flex items-center justify-center gap-2 rounded-lg font-medium no-underline transition-colors border border-white/30 text-white hover:bg-white/10 px-6 py-3 text-base"
      >
        Lihat semua course
      </a>
    </div>
    <ul aria-label="Sebelum mulai" className="-mt-2 m-0 p-0 list-none flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-sm text-white/85">
      {ASSURANCES.map((item) => (
        <li key={item} className="inline-flex items-center gap-1.5">
          <Check size={16} strokeWidth={2.5} className="shrink-0 text-ld-lavender" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  </div>
);

// The navbar renders no onboarding spacer here (SELF_PADDED_HERO_PATHS): while
// the strip shows, the band itself gets 36px more top padding (pt-24 + 36px),
// so the gradient runs up under the transparent header and strip.
const CourseHeroSection: React.FC = () => {
  const bannerShown = useBannerEligible();
  return (
    <CurvedHero
      tone="blue"
      topPadding={bannerShown ? 'pt-[132px]' : 'pt-24'}
      markOpacity="opacity-[0.09]"
      copy={<HeroCopy />}
      // the photo has a real alt (also in api/_lib/pageImages.ts), not decorative
      visualDecorative={false}
      visual={
        <>
          {/* soft white halo behind the learner, lifts the dark hair off the blue */}
          <div className="pointer-events-none absolute inset-x-[5%] top-[10%] bottom-0 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.35),transparent)] blur-2xl" />
          <img
            src={HERO_PHOTO}
            srcSet={`${HERO_PHOTO} 1600w, ${HERO_PHOTO_2X} 3000w`}
            sizes="(min-width: 1024px) 920px, 130vw"
            alt={HERO_ALT}
            width={3000}
            height={1950}
            // LCP candidate: static on purpose (an entrance animation delays LCP).
            fetchPriority="high"
            decoding="async"
            className="relative block h-auto w-[130%] max-w-none -ml-[15%] sm:w-[92%] sm:ml-auto sm:mx-auto lg:w-[158%] lg:ml-[-22%]"
          />
        </>
      }
    />
  );
};

/** Signed-in learner's "Lanjutkan belajar" / graduation card, right under the hero. */
export const CourseLearnerStrip: React.FC = () => (
  <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
    <LearnerCourseCard />
  </div>
);

export default CourseHeroSection;

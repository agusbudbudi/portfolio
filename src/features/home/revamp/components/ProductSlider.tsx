import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import PremiumBadge from '../../../../components/common/PremiumBadge';
import NewBadge from '../../../../components/common/NewBadge';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { PIXEL_PATTERN_SMALL } from '../../../../components/illustration/pixelPattern';
import { GLASS_DARK, GLASS_SURFACE } from '../../../../components/common/glass';
import {
  GlassCourseIcon,
  GlassLibraryIcon,
  GlassMentoringIcon,
  GlassPortfolioIcon,
  GlassSimulatorIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import CourseOutlineShowcase from './CourseOutlineShowcase';
import SimulatorBoardShowcase from './SimulatorBoardShowcase';
import LibrarySearchShowcase from './LibrarySearchShowcase';
import PortfolioBuildShowcase from './PortfolioBuildShowcase';
import MentorReviewShowcase from './MentorReviewShowcase';
import { useConfig } from '../../../../hooks/useConfig';
import { MENTORING_PLANS } from '../../../mentoring/data/pricingPlans';
import CtaLink from './CtaLink';
import { useSwipeSlider } from '../../../../hooks/useSwipeSlider';
import RevampPersonalizeCard from './RevampPersonalizeCard';

// "Semua di Mentor.QA": the five products as a slider (glass tabs on top,
// one card per product, prev/next + dots). Same copy and animated showcases as
// the old home's HomeProducts rows. A showcase plays its intro on mount, so it
// is mounted the first time its slide is opened and kept afterwards.

// Cheapest mentoring price ("Rp99.000"), for the "Mulai dari …" link.
const LOWEST_PRICE = MENTORING_PLANS.reduce(
  (min, p) => (Number(p.price.replace(/\D/g, '')) < Number(min.replace(/\D/g, '')) ? p.price : min),
  MENTORING_PLANS[0].price,
);

interface Product {
  key: string;
  Icon: React.FC<GlassIconProps>;
  label: string;
  panel: string;
  title: string;
  body: string;
  bullets: string[];
  to: string;
  cta: string;
  Visual: React.FC;
  paid?: boolean;
  isNew?: boolean;
  secondary?: { label: string; targetId: string };
}

const ProductSlider: React.FC = () => {
  const { config } = useConfig();
  const minutes = config?.bookingRules.sessionDurationMinutes ?? 60;
  const topicCount = config?.topics.length ?? 7;
  const [at, setAt] = useState(0);
  const [opened, setOpened] = useState<Set<number>>(() => new Set([0]));

  const products: Product[] = [
    {
      key: 'course', isNew: true, Icon: GlassCourseIcon, label: 'QA Course',
      panel: 'bg-gradient-to-br from-indigo-50 to-violet-100',
      title: 'Belajar QA dari nol, terarah sampai lulus',
      body: 'Jalur belajar berurutan yang menggabungkan materi QA Library dan misi QA Simulator. Baca dulu, langsung praktik, lalu lulus bawa portfolio studi kasus. Gratis.',
      bullets: ['Lesson singkat, terbuka satu per satu', 'Misi praktik di aplikasi staging sungguhan', 'Lulus dengan portfolio yang bisa dibagikan'],
      to: '/courses', cta: 'Mulai QA Course', Visual: CourseOutlineShowcase,
    },
    {
      key: 'simulator', Icon: GlassSimulatorIcon, label: 'QA Simulator',
      panel: 'bg-gradient-to-br from-teal-50 to-emerald-100',
      title: 'Rasakan jadi QA di tim produk sungguhan',
      body: 'Project simulasi lengkap dengan PRD, tim squad, dan aplikasi staging yang sengaja berisi bug. Gratis, dan Phase 1 bisa dicoba tanpa login.',
      bullets: ['Review PRD dan temukan gap requirement', 'Tulis test scenario & test case', 'Bug hunting dan bug report di staging', 'Beri rekomendasi rilis Go / No-Go'],
      to: '/qa-simulator', cta: 'Mulai simulasi gratis', Visual: SimulatorBoardShowcase,
    },
    {
      key: 'library', Icon: GlassLibraryIcon, label: 'QA Library',
      panel: 'bg-gradient-to-br from-orange-50 to-amber-100',
      title: 'Materi QA yang langsung kepakai',
      body: 'Artikel praktis dari fundamental testing sampai automation dan AI di QA, ditulis oleh praktisi berdasarkan pengalaman nyata.',
      bullets: ['Fundamental & teknik test design', 'API testing dan automation', 'Tips karier dan workflow QA modern'],
      to: '/qa-library', cta: 'Baca QA Library', Visual: LibrarySearchShowcase,
    },
    {
      key: 'portfolio', Icon: GlassPortfolioIcon, label: 'Portfolio QA',
      panel: 'bg-gradient-to-br from-ld-lilac to-ld-lavender',
      title: 'Tunjukkan skill-mu, bukan cuma CV',
      body: 'Portfolio online gratis dengan link sendiri. Tampilkan project, test case, sertifikasi, dan studi kasus dari QA Simulator dalam satu halaman.',
      bullets: ['Link portfolio pribadi siap dibagikan', 'Project, tools, dan sertifikasi rapi', 'Gratis, tanpa perlu coding'],
      to: '/portfolio', cta: 'Buat portfolio gratis', Visual: PortfolioBuildShowcase,
    },
    {
      key: 'mentoring', paid: true, Icon: GlassMentoringIcon, label: 'Mentoring 1-on-1',
      panel: 'bg-gradient-to-br from-sky-50 to-ld-lavender',
      title: 'Dibimbing langsung oleh praktisi QA',
      body: 'Sesi personal untuk review CV dan portfolio, latihan interview, sampai belajar automation. Pilih mentor dan jadwal sendiri.',
      bullets: [`${minutes} menit per sesi, 1-on-1`, `${topicCount} topik QA & automation`, 'Jadwal fleksibel, termasuk akhir pekan'],
      to: '/mentoring', cta: 'Lihat mentoring',
      secondary: { label: `Mulai dari ${LOWEST_PRICE}`, targetId: 'harga' },
      Visual: MentorReviewShowcase,
    },
  ];
  const last = products.length - 1;

  const go = (i: number) => {
    const next = Math.max(0, Math.min(last, i));
    setAt(next);
    setOpened((s) => (s.has(next) ? s : new Set(s).add(next)));
  };
  // phones: swipe the cards left / right (the track follows the finger)
  const swipe = useSwipeSlider({ atStart: at === 0, atEnd: at === last, onStep: (d) => go(at + d) });

  return (
    <section
      id="program"
      // white, with a soft brand-blue glow coming down from the top edge (the hero's bottom glow, flipped)
      className="relative bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] scroll-mt-16 font-ld-sans"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 lg:py-28 flex flex-col gap-8">
        <div className="max-w-2xl">
          <h2 className="m-0 font-semibold text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
            Lima cara naik level <span className="text-ld-violet">sebagai QA</span>
          </h2>
          <p className="m-0 mt-4 text-base sm:text-lg text-ld-slate leading-relaxed">
            Mulai dari QA Course kalau belum tahu harus mulai dari mana, atau pakai yang kamu butuhkan. Semuanya terhubung dalam satu akun.
          </p>
        </div>

        {/* glass tabs: scroll sideways on phones */}
        <div role="tablist" aria-label="Program Mentor.QA" className="-mx-4 px-4 flex gap-2 overflow-x-auto scrollbar-none sm:mx-0 sm:px-0 sm:flex-wrap">
          {products.map((p, i) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={i === at}
              aria-controls={`program-${p.key}`}
              onClick={() => go(i)}
              className={`shrink-0 relative inline-flex items-center gap-2 rounded-full pl-1.5 pr-4 py-1.5 text-sm font-semibold cursor-pointer transition-colors ${
                i === at ? `${GLASS_DARK} text-white` : `${GLASS_SURFACE} text-ld-graphite hover:text-ld-violet`
              }`}
            >
              <span className={`w-8 h-8 rounded-full flex items-center justify-center ${i === at ? 'bg-white' : ''}`}>
                <p.Icon size={26} />
              </span>
              {p.label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden touch-pan-y -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:rounded-3xl" {...swipe.bind}>
          <div
            className={`flex gap-4 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${swipe.dragging ? '' : 'transition-transform duration-500'}`}
            // one step = a card (100%) + the gap (gap-4 = 16px)
            style={{ transform: `translateX(calc(${-at} * (100% + 16px) + ${swipe.dragX}px))` }}
          >
            {products.map((p, i) => (
              <article
                key={p.key}
                id={`program-${p.key}`}
                role="tabpanel"
                aria-hidden={i !== at}
                inert={i !== at}
                className="shrink-0 basis-full min-w-0 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 rounded-3xl border border-ld-frost bg-white p-3 sm:p-4 lg:p-5"
              >
                <div className="relative flex flex-col justify-center p-4 sm:p-5 lg:p-6">
                  {/* small brand pixel mosaic in the copy column's top-right corner */}
                  <PixelMosaic variant="blue" pattern={PIXEL_PATTERN_SMALL} className="absolute top-4 right-4 opacity-80" style={{ width: 84 }} />
                  <div className="flex items-center gap-3">
                    <p.Icon size={44} className="shrink-0" />
                    <span>
                      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-ld-graphite">
                        {p.label}
                        {p.paid && <PremiumBadge className="normal-case tracking-normal" />}
                        {p.isNew && <NewBadge className="normal-case" />}
                      </span>
                    </span>
                  </div>
                  <h3 className="m-0 mt-4 text-xl sm:text-2xl lg:text-[clamp(20px,1.75vw,25px)] lg:whitespace-nowrap font-semibold text-ld-graphite tracking-[-0.02em] leading-tight">{p.title}</h3>
                  <p className="m-0 mt-3 text-base text-ld-slate leading-relaxed">{p.body}</p>
                  <ul className="m-0 mt-5 p-0 list-none space-y-2">
                    {p.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm text-ld-graphite">
                        <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        </span>
                        {b}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                    <CtaLink to={p.to} className="w-fit">{p.cta}</CtaLink>
                    {p.secondary && (
                      <a
                        href={`#${p.secondary.targetId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(p.secondary!.targetId)?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex w-fit items-center gap-2 px-5 py-2.5 rounded-lg border border-ld-ash bg-white text-ld-graphite text-sm font-medium no-underline hover:border-ld-steel transition-colors"
                      >
                        {p.secondary.label}
                      </a>
                    )}
                  </div>
                </div>
                <div className={`relative flex items-center justify-center p-4 sm:p-5 min-h-[260px] lg:min-h-[360px] rounded-2xl overflow-hidden ${p.panel}`}>
                  {/* showcases in their default look: white cards, hairline border, no shadow (showcaseStyle.ts) */}
                  {/* neighbours mount while dragging, so the card being pulled in isn't empty */}
                  {(opened.has(i) || (swipe.dragging && Math.abs(i - at) === 1)) && (
                    /* the art stages are 360 × 320 (showcaseKit) */
                    <div className="w-full"><p.Visual /></div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="flex justify-center items-center gap-4">
          <button
            type="button"
            aria-label="Program sebelumnya"
            onClick={() => go(at - 1)}
            disabled={at === 0}
            className="w-12 h-12 rounded-full border border-ld-ash bg-white text-ld-graphite flex items-center justify-center cursor-pointer hover:border-ld-steel transition-colors disabled:opacity-40 disabled:cursor-default"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex gap-1">
            {products.map((p, i) => (
              <button
                key={p.key}
                type="button"
                aria-label={`Tampilkan ${p.label}`}
                aria-current={i === at}
                onClick={() => go(i)}
                className="w-7 h-7 border-0 bg-transparent p-0 flex items-center justify-center cursor-pointer"
              >
                <span className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${i === at ? 'w-7 bg-ld-violet' : 'w-2 bg-ld-ash'}`} />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Program berikutnya"
            onClick={() => go(at + 1)}
            disabled={at === last}
            className="w-12 h-12 rounded-full border-0 bg-ld-midnight text-white flex items-center justify-center cursor-pointer hover:bg-ld-onyx transition-colors disabled:opacity-40 disabled:cursor-default"
          >
            <ChevronRight size={20} />
          </button>
        </div>
        {/* not sure which of the five fits: the onboarding questionnaire picks one (hidden once answered) */}
        <RevampPersonalizeCard className="mt-8 sm:mt-10" />
      </div>
    </section>
  );
};

export default ProductSlider;

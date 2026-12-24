import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Clock, FlaskConical, Layers, Route, X } from 'lucide-react';
import LandingFaqSection from '../../../faq/components/LandingFaqSection';
import { CourseLevelIcon } from '../../../../components/illustration/CourseLevelIcons';
import { QaCourseIcon } from '../../../../components/illustration/ProductIcons';
import {
  GlassBookIcon, GlassCertificateIcon, GlassFintechIcon, GlassMentoringIcon, GlassSimulatorIcon, type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { adminWhatsAppUrl } from '../../../../lib/contact';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { PRIMARY_CTA } from '../../../home/revamp/components/CtaLink';
import LaptopSimulatorMockup, { SCREEN_H, SCREEN_W } from '../../../qa-simulator/components/landing/LaptopSimulatorMockup';
import type { QaCourseSummary } from '../../../../types/qaCourse';
import { QA_COURSE_LEVEL_LABEL } from '../../../../types/qaCourse';
import { COMING_SOON } from './content';
import { coursePath } from '../../lib/coursePath';
import ComingSoonArt from './ComingSoonArt';
import { trackCourseCardClicked, trackCourseLandingCta } from './landingAnalytics';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { useLearnerCourses } from '../../hooks/useLearnerCourses';
import { cardProgressBySlug, type CardProgress } from '../../lib/cardProgress';

// ── Fact rail (under the hero, same as the /qa-simulator SimFactRail) ──────

// Live totals of the published courses. Same height while loading (tiles
// pulse) so the list band below doesn't jump; hidden when there is nothing.
export const CourseFactRail: React.FC<{ courses: QaCourseSummary[] | null; error: string | null }> = ({ courses, error }) => {
  if (error || (courses && courses.length === 0)) return null;
  const sum = (key: 'articleCount' | 'missionCount') => (courses ?? []).reduce((n, c) => n + c[key], 0);
  const facts = [
    { big: courses ? String(courses.length) : '', small: 'course, dari pemula sampai lanjutan' },
    { big: courses ? String(sum('articleCount')) : '', small: 'materi singkat yang ditulis praktisi' },
    { big: courses ? String(sum('missionCount')) : '', small: 'misi praktik di QA Simulator' },
  ];
  return (
    <section aria-label="Fakta QA Course" aria-busy={courses === null || undefined} className="bg-ld-canvas border-b border-ld-frost font-ld-sans">
      <ul className="m-0 list-none max-w-[1200px] mx-auto px-4 sm:px-6 py-6 lg:py-8 grid grid-cols-3 gap-x-4 sm:gap-x-6">
        {facts.map((f) => (
          <li key={f.small} className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
            {f.big ? (
              <span className="text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] leading-none text-ld-onyx tabular-nums">{f.big}</span>
            ) : (
              <span aria-hidden="true" className="block w-10 h-[30px] sm:h-10 rounded-md bg-ld-frost animate-pulse" />
            )}
            <span className="text-xs sm:text-sm leading-snug text-ld-slate">{f.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

// ── Course list (white band with blue side glows, same as the QA Simulator
// "Pilih project" section) ─────────────────────────────────────────────────

// The thumbnail already shows the title, level and module/materi/misi/jam
// counts, so the body shows the counts only when there is no thumbnail and
// spends that row on the learning path instead: step N of M, after which
// course (coursePath). Step 1 also gets a "Mulai di sini" chip until the
// learner has started any course. Signed-in learners see their progress on
// the courses they started (cardProgressBySlug): a chip + a thin bar under the
// thumbnail; a finished course links to its graduation page.
const CourseCard: React.FC<{
  course: QaCourseSummary; step: number; total: number; after: string | null; progress?: CardProgress; startedAny: boolean;
}> = ({ course, step, total, after, progress, startedAny }) => (
  <Link
    to={progress?.kind === 'finished' ? `/courses/${course.slug}/selesai` : `/courses/${course.slug}`}
    onClick={() => trackCourseCardClicked({ course: course.slug, level: course.level, step })}
    className="group flex flex-col h-full rounded-2xl bg-white border border-ld-frost overflow-hidden no-underline hover:shadow-[0_6px_16px_rgba(16,60,120,0.12)] transition-shadow"
  >
    {course.thumbnailUrl && <img src={course.thumbnailUrl} alt={`Thumbnail ${course.title}`} className="w-full aspect-video object-cover" loading="lazy" />}
    {progress && (
      <div
        className="h-1 w-full bg-ld-frost"
        role="progressbar"
        aria-label={`Progress ${course.title}`}
        aria-valuenow={progress.kind === 'finished' ? 100 : progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-emerald-500" style={{ width: `${progress.kind === 'finished' ? 100 : progress.percent}%` }} />
      </div>
    )}
    <div className="flex flex-col flex-1 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-widest bg-ld-lilac text-ld-violet">
          <CourseLevelIcon level={course.level} size={28} tile={false} className="shrink-0 -my-1" />
          {QA_COURSE_LEVEL_LABEL[course.level]}
        </span>
        {step === 1 && total > 1 && !startedAny && (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-widest bg-ld-violet text-white">Mulai di sini</span>
        )}
        {progress?.kind === 'in-progress' && (
          <span className="ml-auto inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-ld-cloud text-ld-graphite tabular-nums">
            {progress.percent}% selesai
          </span>
        )}
        {progress?.kind === 'finished' && (
          <span className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700">
            <Check size={12} strokeWidth={3} aria-hidden="true" /> Lulus
          </span>
        )}
      </div>
      <h3 className="m-0 mt-4 text-lg font-semibold leading-snug text-ld-graphite group-hover:text-ld-violet transition-colors">{course.title}</h3>
      <p className="m-0 mt-2 text-sm leading-relaxed text-ld-slate line-clamp-3">{course.description}</p>
      {/* spacer (not flex-1 on the clamped text, which would show a 4th line) keeps the footers aligned */}
      <div className="flex-1" />
      {!course.thumbnailUrl && (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ld-steel">
          <span className="inline-flex items-center gap-1"><Layers size={12} /> {course.moduleCount} modul</span>
          <span className="inline-flex items-center gap-1"><BookOpen size={12} /> {course.articleCount} materi</span>
          <span className="inline-flex items-center gap-1"><FlaskConical size={12} /> {course.missionCount} misi</span>
          <span className="inline-flex items-center gap-1"><Clock size={12} /> ±{course.estimatedHours} jam</span>
        </div>
      )}
      {total > 1 && (
        <p className="m-0 mt-4 flex items-start gap-1.5 text-xs leading-snug text-ld-steel">
          <Route size={13} className="shrink-0 mt-px text-ld-violet" aria-hidden="true" />
          <span>
            <span className="font-semibold text-ld-graphite">Langkah {step} dari {total}</span>
            {after ? <> · setelah {after}</> : ' · tanpa syarat'}
          </span>
        </p>
      )}
      <div className="mt-5 pt-4 border-t border-ld-frost/70">
        <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${progress?.kind === 'finished' ? 'text-emerald-700' : 'text-ld-violet'}`}>
          {progress?.kind === 'in-progress' ? 'Lanjutkan belajar' : progress?.kind === 'finished' ? 'Lihat hasil kelulusan' : 'Lihat kurikulum'}
          <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </div>
  </Link>
);

// Loading placeholder with the card's anatomy (16:9 slot, then the body rows).
// Each bar sits in a box as tall as the real text line (Bar), so the band
// keeps its height when the cards arrive.
const Bar: React.FC<{ line: string; className: string }> = ({ line, className }) => (
  <span className={`flex items-center ${line}`}><span className={`block rounded ${className}`} /></span>
);

const CourseCardSkeleton: React.FC = () => (
  <div aria-hidden="true" className="flex flex-col h-full rounded-2xl border border-ld-frost bg-white overflow-hidden animate-pulse motion-reduce:animate-none">
    <div className="w-full aspect-video bg-ld-cloud" />
    <div className="flex flex-col flex-1 p-6">
      <span className="h-7 w-24 rounded-md bg-ld-frost" />
      <Bar line="mt-4 h-[25px]" className="h-5 w-3/4 bg-ld-frost" />
      <span className="mt-2 flex flex-col">
        <Bar line="h-[23px]" className="h-3.5 w-full bg-ld-cloud" />
        <Bar line="h-[23px]" className="h-3.5 w-[92%] bg-ld-cloud" />
        <Bar line="h-[23px]" className="h-3.5 w-2/3 bg-ld-cloud" />
      </span>
      <Bar line="mt-4 h-[17px]" className="h-3 w-1/2 bg-ld-cloud" />
      <span className="mt-5 pt-4 border-t border-ld-frost/70"><Bar line="h-5" className="h-4 w-28 bg-ld-frost" /></span>
    </div>
  </div>
);

// Same anatomy as CourseCard (16:9 thumbnail slot, then body) so all cards in
// the row line up.
const ComingSoonCard: React.FC<(typeof COMING_SOON)[number]> = ({ slug, level, title, description }) => (
  <div aria-disabled="true" className="flex flex-col h-full rounded-2xl border border-dashed border-ld-ash bg-white/70 overflow-hidden">
    <ComingSoonArt slug={slug} />
    <div className="flex flex-col flex-1 p-6">
      <span className="self-start px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-widest bg-ld-cloud text-ld-slate">{level}</span>
      <h3 className="m-0 mt-4 text-lg font-semibold leading-snug text-ld-graphite">{title}</h3>
      <p className="m-0 mt-2 text-sm leading-relaxed text-ld-slate flex-1">{description}</p>
      <div className="mt-5 pt-4 border-t border-ld-frost/70">
        <span className="text-sm font-medium text-ld-steel">Segera hadir</span>
      </div>
    </div>
  </div>
);

// Horizontal, scroll-snapping slider at every breakpoint (same pattern as the
// QA Simulator projects band): native scroll so swipe/trackpad/keyboard work,
// prev/next buttons that disable at the ends and hide when everything fits.
// The track is full-bleed while the first card lines up with the content
// column: --bleed = viewport edge to that column (1200px max + px-4/sm:px-6).
// py-4 -my-4 keeps the cards' shadow from being clipped by the scroll box.
const TRACK = 'flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-[var(--bleed)] px-[var(--bleed)] scroll-px-[var(--bleed)] [--bleed:calc(max(0px,(100vw-1200px)/2)+1rem)] sm:[--bleed:calc(max(0px,(100vw-1200px)/2)+1.5rem)] py-4 -my-4';
const SLIDE = 'shrink-0 snap-start w-[82%] sm:w-[340px] lg:w-[372px]';
const NAV_BTN = 'w-10 h-10 flex items-center justify-center rounded-full border border-ld-ash bg-white text-ld-graphite cursor-pointer transition-colors hover:border-ld-violet hover:text-ld-violet active:border-ld-violet active:text-ld-violet disabled:opacity-40 disabled:cursor-default disabled:hover:border-ld-ash disabled:hover:text-ld-graphite disabled:active:border-ld-ash disabled:active:text-ld-graphite';

const CourseSlider: React.FC<{ children: React.ReactNode; count: number; label: string }> = ({ children, count, label }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update, count]);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    const slide = el?.firstElementChild as HTMLElement | null;
    if (!el || !slide) return;
    el.scrollBy({ left: dir * (slide.offsetWidth + 20), behavior: 'smooth' });
  };

  return (
    <div>
      <div ref={trackRef} onScroll={update} className={TRACK} aria-label={label}>
        {children}
      </div>
      {!(edge.start && edge.end) && (
        <div className="flex justify-end gap-2 mt-6">
          <button type="button" onClick={() => scrollBy(-1)} disabled={edge.start} aria-label="Course sebelumnya" className={NAV_BTN}><ChevronLeft size={18} /></button>
          <button type="button" onClick={() => scrollBy(1)} disabled={edge.end} aria-label="Course berikutnya" className={NAV_BTN}><ChevronRight size={18} /></button>
        </div>
      )}
    </div>
  );
};

export const CourseListSection: React.FC<{
  courses: QaCourseSummary[] | null;
  error: string | null;
  onRetry: () => void;
}> = ({ courses, error, onRetry }) => {
  // signed-in learner's progress per course (same shared cache as the hero card)
  const token = useAdminAuthStore((s) => s.token);
  const { rows } = useLearnerCourses(token);
  const progressBySlug = token && rows ? cardProgressBySlug(rows) : new Map<string, CardProgress>();
  const startedAny = progressBySlug.size > 0;
  return (
  <section
    id="course"
    // white centre, soft brand-blue glow from the left and right edges (same as /qa-simulator "Pilih project")
    className="relative overflow-hidden py-16 md:py-24 scroll-mt-16 bg-white bg-[radial-gradient(ellipse_42%_75%_at_0%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%),radial-gradient(ellipse_42%_75%_at_100%_50%,rgba(59,158,255,0.14),rgba(201,228,255,0.2)_45%,transparent_75%)]"
  >
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6">
      <div className="max-w-2xl mb-10">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Pilih course</p>
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl lg:text-[44px] tracking-[-0.02em] text-ld-graphite leading-[1.1] text-balance">Jalur belajar yang bisa kamu ikuti</h2>
      </div>

      {courses === null && !error && (
        <div className={TRACK} role="status" aria-label="Memuat course…">
          {[0, 1, 2].map((i) => <div key={i} className={SLIDE}><CourseCardSkeleton /></div>)}
        </div>
      )}
      {error && (
        <div className="text-center py-16 rounded-2xl border border-ld-frost bg-white">
          <p className="m-0 mb-4 text-sm text-ld-slate">{error}</p>
          <button type="button" onClick={onRetry} className="px-5 py-2.5 rounded-lg bg-ld-violet text-white text-sm font-medium cursor-pointer border-none hover:bg-[#1f87e6] transition-colors">Coba lagi</button>
        </div>
      )}
      {courses && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-ld-ash bg-white px-6 py-12 text-center">
          <p className="m-0 text-base font-semibold text-ld-graphite">Course pertama sedang disiapkan</p>
          <p className="m-0 mt-2 text-sm text-ld-slate">
            Sambil menunggu, coba praktik langsung di <Link to="/qa-simulator" className="text-ld-violet font-medium">QA Simulator</Link>.
          </p>
        </div>
      )}
      {courses && courses.length > 0 && (
        <CourseSlider count={courses.length} label="Daftar course">
          {coursePath(courses).map(({ course, step, after }) => (
            <div key={course.id} className={SLIDE}>
              <CourseCard course={course} step={step} total={courses.length} after={after} progress={progressBySlug.get(course.slug)} startedAny={startedAny} />
            </div>
          ))}
          {COMING_SOON.filter((p) => !courses.some((c) => c.slug === p.slug)).map((p) => (
            <div key={p.slug} className={SLIDE}><ComingSoonCard {...p} /></div>
          ))}
        </CourseSlider>
      )}
    </div>
  </section>
  );
};

// ── How it works ────────────────────────────────────────────────────────────

// Each step leads with a real product screen in a browser frame on a
// brand-blue gradient panel, bleeding off the panel's right and bottom edges:
// - Belajar: a QA Course lesson (Junior QA Ready, lesson 1)
// - Praktik: the SplitBill mission it links to (QA Simulator phase 1)
// - Bukti: a sample course certificate (fictional learner)
// Screens: Playwright at 1440x900 @2x from localhost, cropped, then
// cwebp -q 84 -resize 1200 0 → public/qa-course/screen-*.webp. Alt text = the
// same text as api/_lib/pageImages.ts.
const STEPS = [
  {
    image: '/qa-course/screen-lesson.webp', width: 1200, height: 749, url: 'mentorqa.com/qa-library/cara-membaca-prd-sebagai-qa',
    alt: 'Halaman lesson QA Course Junior QA Ready: daftar modul di kiri, materi Cara Membaca PRD sebagai QA di kanan',
    title: 'Belajar', body: 'Materi singkat 5 sampai 10 menit per topik, ditulis praktisi dengan contoh dari aplikasi sehari-hari.',
  },
  {
    image: '/qa-course/screen-mission.webp', width: 1200, height: 749, url: 'mentorqa.com/qa-simulator/splitbill',
    alt: 'Misi QA Simulator SplitBill: phase Requirement Analysis, chat dari QA Lead, dan PRD di panel kanan',
    title: 'Praktik', body: 'Setiap modul diakhiri misi di QA Simulator: PRD, tim, dan aplikasi staging yang benar-benar bisa kamu tes.',
  },
  {
    image: '/qa-course/screen-certificate.webp', width: 1200, height: 849, url: 'mentorqa.com/c/K7Q2MX',
    alt: 'Contoh sertifikat QA Course Junior QA Ready yang bisa diverifikasi di mentorqa.com',
    title: 'Bukti', body: 'Hasil misi tersusun jadi portfolio studi kasus, plus sertifikat terverifikasi. Bagikan lewat link publik atau unduh PDF.',
  },
];

// Minimal browser chrome: three dots and the page address.
const BrowserFrame: React.FC<{ url: string; children: React.ReactNode }> = ({ url, children }) => (
  <div className="rounded-lg overflow-hidden bg-white ring-1 ring-white/40 shadow-[0_20px_40px_-16px_rgba(8,30,70,0.55)]">
    <div aria-hidden="true" className="flex items-center gap-2 px-3 h-7 border-b border-ld-frost bg-ld-cloud">
      <span className="flex gap-1">
        <span className="w-2 h-2 rounded-full bg-[#ff5f57]" />
        <span className="w-2 h-2 rounded-full bg-[#febc2e]" />
        <span className="w-2 h-2 rounded-full bg-[#28c840]" />
      </span>
      <span className="ml-1 min-w-0 truncate rounded bg-white px-2 py-0.5 text-[10px] text-ld-steel">{url}</span>
    </div>
    {children}
  </div>
);

// Background: white with a faint blue glow from the top centre, same as the
// /qa-simulator FAQ section.
export const CourseHowItWorksSection: React.FC = () => (
  <section className="py-16 md:py-24 bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
      <div className="text-center mb-10 md:mb-14">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Cara kerja</p>
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite">Belajar, praktik, lalu buktikan</h2>
        <p className="m-0 mt-4 text-ld-slate max-w-xl mx-auto leading-relaxed">Setiap modul mengulang tiga langkah ini, sampai semua skill dasar QA terkumpul jadi satu portfolio.</p>
      </div>
      {/* Mobile: one card per row. md+: 3 columns. */}
      <ol className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-5">
        {STEPS.map(({ image, width, height, url, alt, title, body }, i) => (
          <li key={title} className="flex flex-col rounded-2xl border border-ld-frost bg-white p-3">
            {/* brand-blue panel fading to white towards the bottom: one colour whose
                opacity eases out over a white base, so the blend has no bands */}
            <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-white bg-[linear-gradient(180deg,rgba(37,144,255,1)_0%,rgba(37,144,255,0.86)_12%,rgba(37,144,255,0.7)_25%,rgba(37,144,255,0.54)_38%,rgba(37,144,255,0.4)_50%,rgba(37,144,255,0.27)_62%,rgba(37,144,255,0.16)_74%,rgba(37,144,255,0.07)_86%,rgba(37,144,255,0)_100%)]">
              <div className="absolute left-[10%] top-[14%] w-[112%]">
                <BrowserFrame url={url}>
                  <img src={image} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="block w-full h-auto" />
                </BrowserFrame>
              </div>
            </div>
            <div className="px-2 pt-4 pb-2 md:px-3 md:pt-5 md:pb-3">
              <p className="m-0 text-sm font-semibold text-ld-violet tabular-nums">Langkah {i + 1}</p>
              <h3 className="m-0 mt-1 text-xl md:text-2xl font-semibold tracking-[-0.01em] text-ld-graphite">{title}</h3>
              <p className="m-0 mt-2 md:mt-3 text-[15px] md:text-base text-ld-slate leading-relaxed">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

// ── Comparison: why this course is different ────────────────────────────────

const COMPARE: { label: string; icon: React.FC<GlassIconProps>; typical: string; ours: string }[] = [
  { label: 'Format belajar', icon: GlassBookIcon, typical: 'Video panjang', ours: 'Materi singkat yang nyaman dibaca di HP' },
  { label: 'Latihan', icon: GlassSimulatorIcon, typical: 'Kuis pilihan ganda', ours: 'Misi kerja QA dengan PRD dan aplikasi staging' },
  { label: 'Hasil akhir', icon: GlassCertificateIcon, typical: 'Sertifikat saja', ours: 'Sertifikat terverifikasi plus portfolio berisi test case dan bug report buatanmu' },
  { label: 'Konteks', icon: GlassFintechIcon, typical: 'Contoh generik', ours: 'Studi kasus produk lokal: fintech dan e-commerce' },
];

// One flat grid (header + rows) so a single raised card can sit behind the
// whole "QA Course" column from sm up (grid item spanning every row, under
// the cells). Phones: the label gets its own row and the QA Course cells a
// lilac tint instead of the card.
const COMPARE_GRID = 'grid grid-cols-2 sm:grid-cols-[200px_1fr_1fr]';

// Background: same as "Cara kerja" (white, faint blue glow from the top
// centre, as the /qa-simulator FAQ).
export const CourseCompareSection: React.FC = () => (
  <section className="py-16 md:py-24 bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
    <div className="max-w-[960px] mx-auto px-4 sm:px-6">
      <div className="text-center mb-10 md:mb-12">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">Kenapa berbeda</p>
        <h2 className="m-0 font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite">Sertifikat saja tidak cukup</h2>
        <p className="m-0 mt-4 text-ld-slate max-w-xl mx-auto leading-relaxed">Recruiter ingin melihat cara kamu bekerja. Karena itu sertifikat QA Course selalu terhubung ke bukti kerjamu, bukan ke nilai kuis.</p>
      </div>

      <div className={`relative ${COMPARE_GRID} rounded-2xl border border-ld-frost bg-white sm:bg-white/60`}>
        {/* raised QA Course column (sm+): the card under the cells; its blue
            outline is a second layer drawn above them (end of the grid), so
            the row hairlines stop under it instead of cutting through */}
        <div
          aria-hidden="true"
          className="hidden sm:block col-start-3 -my-2 rounded-2xl bg-white shadow-[0_16px_32px_-16px_rgba(37,144,255,0.45)]"
          style={{ gridRow: `1 / span ${COMPARE.length + 1}` }}
        />

        {/* header row */}
        <span className="hidden sm:block row-start-1 col-start-1" />
        <span className="row-start-1 col-start-1 sm:col-start-2 px-5 pt-5 pb-3 text-xs font-semibold uppercase tracking-widest text-ld-fog">Course pada umumnya</span>
        <span className="relative row-start-1 col-start-2 sm:col-start-3 px-5 pt-5 pb-3 flex items-center gap-2 bg-ld-lilac/40 sm:bg-transparent rounded-tr-2xl">
          <QaCourseIcon size={22} className="shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-widest text-ld-violet">QA Course</span>
        </span>

        {COMPARE.map(({ label, icon: Icon, typical, ours }, i) => {
          const last = i === COMPARE.length - 1;
          // explicit row from sm up: the raised column already fills column 3,
          // auto-placement would push these cells below it
          const row = { '--row': i + 2 } as React.CSSProperties;
          return (
            <React.Fragment key={label}>
              <span style={row} className="col-span-2 sm:col-span-1 sm:col-start-1 sm:[grid-row:var(--row)] px-5 py-3 sm:py-5 border-t border-b sm:border-b-0 border-ld-frost flex items-center gap-2.5 text-sm font-semibold text-ld-onyx">
                <Icon size={28} className="shrink-0" />
                {label}
              </span>
              <span style={row} className="sm:col-start-2 sm:[grid-row:var(--row)] px-5 py-3 sm:py-5 sm:border-t border-ld-frost flex items-start sm:items-center gap-2 text-sm leading-relaxed text-ld-steel">
                <span className="mt-0.5 sm:mt-0 flex w-4 h-4 shrink-0 items-center justify-center rounded-full bg-ld-frost"><X size={10} strokeWidth={3} className="text-ld-fog" /></span>
                {typical}
              </span>
              <span style={row} className={`relative sm:col-start-3 sm:[grid-row:var(--row)] px-5 py-3 sm:py-5 sm:border-t border-ld-frost flex items-start sm:items-center gap-2 text-sm leading-relaxed font-medium text-ld-graphite bg-ld-lilac/40 sm:bg-transparent ${last ? 'rounded-br-2xl' : ''}`}>
                <span className="mt-0.5 sm:mt-0 flex w-4 h-4 shrink-0 items-center justify-center rounded-full bg-emerald-500"><Check size={10} strokeWidth={3.5} className="text-white" /></span>
                {ours}
              </span>
            </React.Fragment>
          );
        })}
        <div
          aria-hidden="true"
          className="hidden sm:block relative z-10 pointer-events-none col-start-3 -my-2 rounded-2xl ring-2 ring-ld-violet"
          style={{ gridRow: `1 / span ${COMPARE.length + 1}` }}
        />
      </div>

      {/* Proof: what "terverifikasi" means, with the real search page. */}
      <div className="mt-6 rounded-2xl border border-ld-frost bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <img
          src="/qa-course/screen-certificate.webp"
          alt="Contoh sertifikat QA Course Junior QA Ready yang bisa diverifikasi di mentorqa.com"
          width={1200}
          height={849}
          loading="lazy"
          decoding="async"
          className="block w-full sm:w-[200px] h-auto shrink-0 rounded-lg border border-ld-frost shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
        />
        <div className="flex-1 min-w-0">
          <p className="m-0 text-base font-semibold text-ld-graphite">Bisa dicek siapa saja, bukan sekadar PDF</p>
          <p className="m-0 mt-1.5 text-sm leading-relaxed text-ld-slate">
            Setiap sertifikat punya kode unik dan halaman verifikasi publik. Recruiter bisa membukanya, lalu lanjut ke portfolio hasil misimu.
          </p>
        </div>
        <Link
          to="/c"
          onClick={() => trackCourseLandingCta('proof', 'verify_certificate')}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-ld-ash bg-white px-4 py-2.5 text-sm font-medium text-ld-graphite no-underline hover:border-ld-violet hover:text-ld-violet transition-colors"
        >
          Cek sertifikat <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  </section>
);

// ── FAQ + final CTA ─────────────────────────────────────────────────────────

// Same layout as the Home FAQ (RevampFaq) and /qa-simulator: title, description
// and a "still have questions?" card on the left (sticky on desktop), the
// accordion on the right. Questions = FAQs toggled on for the courses landing
// in Admin > Content > FAQ.
export const CourseFaqSection: React.FC = () => (
  <LandingFaqSection
    landing="courses"
    // white, with a soft brand-blue glow coming down from the top edge (same as Home)
    sectionClassName="py-16 md:py-24 bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] font-ld-sans"
    containerClassName="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start"
    listClassName="max-w-none! mx-0! w-full"
    header={
      /* title + description on the left, stays in view while the answers scroll */
      <div className="lg:sticky lg:top-24">
        <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-widest text-ld-violet">FAQ</p>
        <h2 className="m-0 mb-4 font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
          Pertanyaan yang <span className="text-ld-violet">sering diajukan</span>
        </h2>
        <p className="m-0 text-ld-slate max-w-md text-base sm:text-lg leading-relaxed">
          Soal biaya, login, lama belajar, sampai sertifikat. Semua yang biasa ditanyakan sebelum mulai course.
        </p>

        {/* still unsure: talk to the mentor */}
        <div className="mt-8 max-w-md rounded-xl bg-ld-cloud p-5 flex items-start gap-4">
          <span className="w-12 h-12 shrink-0 rounded-full bg-white flex items-center justify-center">
            <GlassMentoringIcon size={32} />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold text-ld-onyx">Masih ada pertanyaan?</p>
            <p className="m-0 mt-1 text-sm text-ld-slate leading-relaxed">
              Tanya langsung, misalnya course mana yang cocok untuk mulai.
            </p>
            <a
              href={adminWhatsAppUrl('Halo, saya mau tanya soal QA Course')}
              target="_blank"
              onClick={() => trackCourseLandingCta('faq', 'whatsapp')}
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 min-h-11 px-4 rounded-lg border border-ld-ash bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-steel hover:text-ld-onyx transition-colors"
            >
              <WhatsAppIcon size={16} />
              Chat via WhatsApp
            </a>
          </div>
        </div>
      </div>
    }
  />
);

// Same blue band as the /qa-simulator final CTA (SimFinalCtaSection): copy
// on the left, a MacBook on the right showing a real QA Course lesson
// (course-lesson-screen, also on the home hero), flush on the section's
// bottom edge over a pixel mosaic. Main button = the site-wide first step
// (Junior QA Ready).
export const CourseFinalCtaSection: React.FC = () => (
  <section className="relative overflow-hidden pt-16 md:pt-24 bg-gradient-to-br from-ld-violet to-[#1f87e6] font-ld-sans">
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 lg:gap-10">
      <div className="lg:self-center lg:pb-24">
        <h2 className="m-0 font-semibold text-3xl md:text-[36px] lg:text-[42px] tracking-[-0.025em] text-white leading-[1.15] text-balance">
          Langkah pertamamu jadi QA dimulai dari satu artikel
        </h2>
        <p className="m-0 mt-4 text-white/85 text-base sm:text-lg leading-relaxed">
          Baca lesson pertama sekarang tanpa daftar. Login gratis kapan pun kamu siap untuk menyimpan progress dan lanjut ke misi praktik.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            to={PRIMARY_CTA.to}
            onClick={() => trackCourseLandingCta('final', 'first_course')}
            className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-ld-violet text-sm font-semibold no-underline hover:bg-ld-lilac transition-colors"
          >
            Mulai belajar gratis <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/qa-simulator"
            onClick={() => trackCourseLandingCta('final', 'qa_simulator')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-white/50 text-white text-sm font-medium no-underline hover:bg-white/10 transition-colors"
          >
            Langsung ke QA Simulator
          </Link>
        </div>
        <ul aria-label="Sebelum mulai" className="m-0 mt-6 p-0 list-none flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
          {/* two items: a third wrapped to its own line in the narrow copy column */}
          {['Lesson pertama tanpa login', 'Sertifikat terverifikasi'].map((item) => (
            <li key={item} className="inline-flex items-center gap-1.5">
              <Check size={16} strokeWidth={2.5} className="shrink-0 text-ld-lavender" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative self-end w-full max-w-[640px] mx-auto lg:mx-0 lg:max-w-none lg:w-[calc(100%+3rem)] xl:w-[calc(100%+5rem)]">
        <PixelMosaic variant="white" className="absolute -top-10 -right-6 sm:-right-10" style={{ width: 'min(70%, 400px)' }} />
        <LaptopSimulatorMockup
          flush
          className="relative"
          screen={
            <img
              src="/shared/img/home/course-lesson-screen-1200.webp"
              srcSet="/shared/img/home/course-lesson-screen-1200.webp 1200w, /shared/img/home/course-lesson-screen-2400.webp 2400w"
              sizes={`${SCREEN_W}px`}
              alt=""
              width={SCREEN_W}
              height={SCREEN_H}
              loading="lazy"
              decoding="async"
              className="block max-w-none object-cover object-top"
              style={{ width: SCREEN_W, height: SCREEN_H }}
            />
          }
        />
      </div>
    </div>
  </section>
);

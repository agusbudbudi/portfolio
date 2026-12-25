import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CloudOff, RotateCw } from 'lucide-react';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';
import { GlassClockIcon, GlassLayersIcon } from '../../../components/illustration/GlassProgramIcons';
import type { QaCourseSummary } from '../../../types/qaCourse';
import { QA_COURSE_LEVEL_LABEL } from '../../../types/qaCourse';
import { cachedTrayCourses, onTrayCourses, prefetchTrayCourses } from '../lib/trayCourses';
import { COMING_SOON, COURSE_PATH } from './landing/content';

// Header "QA Course" tray (desktop): every published course as a compact card,
// the planned ones after it, and a link to the /courses landing page.
// Data: lib/trayCourses (localStorage cache + prefetch on hover/idle), so the
// tray rarely shows a skeleton; a fresh copy always loads in the background.

type ListState = { status: 'loading' } | { status: 'ready'; courses: QaCourseSummary[] } | { status: 'error' };

const CourseCard: React.FC<{ course: QaCourseSummary; onNavigate: () => void }> = ({ course, onNavigate }) => (
  <Link
    to={`/courses/${course.slug}`}
    onClick={onNavigate}
    className="group flex items-center gap-3 h-full rounded-xl border border-ld-frost bg-white p-2.5 no-underline transition-colors hover:border-ld-violet/50 hover:bg-ld-lilac/30"
  >
    <span className="relative w-[96px] aspect-[16/9] shrink-0 rounded-lg bg-ld-lilac flex items-center justify-center overflow-hidden">
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt="" width={96} height={54} className="absolute inset-0 w-full h-full object-cover" decoding="async" />
      ) : (
        <QaCourseIcon size={28} />
      )}
    </span>
    <span className="min-w-0 flex-1 flex flex-col">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-violet">{QA_COURSE_LEVEL_LABEL[course.level]}</span>
      <span className="text-[13px] font-semibold leading-snug truncate text-ld-onyx group-hover:text-ld-violet transition-colors">{course.title}</span>
      <span className="mt-0.5 flex items-center gap-2.5 text-[11px] text-ld-steel">
        <span className="inline-flex items-center gap-1"><GlassLayersIcon size={14} /> {course.articleCount + course.missionCount} lesson</span>
        <span className="inline-flex items-center gap-1"><GlassClockIcon size={14} /> ±{course.estimatedHours} jam</span>
      </span>
    </span>
  </Link>
);

const ComingSoonCard: React.FC<(typeof COMING_SOON)[number]> = ({ level, title }) => (
  <div aria-disabled="true" className="flex items-center gap-3 h-full rounded-xl border border-dashed border-ld-ash bg-white/60 p-2.5">
    <span className="w-[96px] aspect-[16/9] shrink-0 rounded-lg bg-ld-cloud flex items-center justify-center">
      <QaCourseIcon size={28} className="opacity-50 grayscale" />
    </span>
    <span className="min-w-0 flex-1 flex flex-col">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-fog">{level} · Segera hadir</span>
      <span className="text-[13px] font-semibold leading-snug truncate text-ld-slate">{title}</span>
    </span>
  </div>
);

const CoursesTrayPanel: React.FC<{ id: string; onNavigate: () => void }> = ({ id, onNavigate }) => {
  const [state, setState] = useState<ListState>(() => {
    const cached = cachedTrayCourses();
    return cached ? { status: 'ready', courses: cached } : { status: 'loading' };
  });

  // Always revalidate in the background; update when fresh data arrives.
  useEffect(() => {
    let cancelled = false;
    const onFresh = (courses: QaCourseSummary[]) => { if (!cancelled) setState({ status: 'ready', courses }); };
    const off = onTrayCourses(onFresh);
    prefetchTrayCourses()
      .then(onFresh)
      .catch(() => { if (!cancelled) setState((s) => (s.status === 'ready' ? s : { status: 'error' })); });
    return () => { cancelled = true; off(); };
  }, []);

  const courses = state.status === 'ready' ? state.courses : [];
  // Planned courses only fill what's left of the first row of 3.
  const upcoming = COMING_SOON
    .filter((p) => !courses.some((c) => c.slug === p.slug))
    .slice(0, Math.max(0, 3 - (courses.length % 3 || 3)));
  const cards = [
    ...courses.map((c) => ({ kind: 'course' as const, c })),
    ...upcoming.map((p) => ({ kind: 'soon' as const, p })),
  ];

  return (
    <div id={id} role="region" aria-label="Daftar QA Course" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5">
      {state.status === 'loading' && (
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => <div key={i} className="h-[70px] rounded-xl bg-ld-cloud animate-pulse" />)}
        </div>
      )}
      {state.status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-xl border border-ld-frost bg-ld-cloud/50 px-4 py-4">
          <span className="flex items-center gap-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-ld-violet border border-ld-frost">
              <CloudOff size={17} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ld-onyx">Daftar course belum bisa dimuat</span>
              <span className="block text-xs text-ld-slate">Cek koneksi internetmu lalu coba lagi.</span>
            </span>
          </span>
          <button
            type="button"
            onClick={() => { setState({ status: 'loading' }); prefetchTrayCourses().then((c) => setState({ status: 'ready', courses: c })).catch(() => setState({ status: 'error' })); }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer transition-colors"
          >
            <RotateCw size={14} aria-hidden="true" /> Coba lagi
          </button>
        </div>
      )}
      {state.status === 'ready' && (
        <ul className="m-0 p-0 list-none grid grid-cols-3 gap-2.5">
          {cards.map((item) => (
            <li key={item.kind === 'course' ? item.c.id : item.p.slug}>
              {item.kind === 'course' ? <CourseCard course={item.c} onNavigate={onNavigate} /> : <ComingSoonCard {...item.p} />}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center justify-between gap-4 rounded-lg bg-ld-cloud px-4 py-2.5 text-xs text-ld-slate">
        <span>Belajar QA dari nol, gratis: materi singkat, misi praktik di QA Simulator, lalu lulus bawa portfolio.</span>
        <Link to={COURSE_PATH} onClick={onNavigate} className="inline-flex items-center gap-1 shrink-0 font-medium text-ld-violet no-underline hover:underline">
          Lihat semua course <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default CoursesTrayPanel;

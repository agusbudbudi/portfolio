import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Layers } from 'lucide-react';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';
import type { QaCourseSummary } from '../../../types/qaCourse';
import { QA_COURSE_LEVEL_LABEL } from '../../../types/qaCourse';
import { fetchCourses } from '../lib/courseApi';
import { COMING_SOON, COURSE_PATH } from './landing/content';

// Header "QA Course" tray (desktop): every published course as a card, the
// planned ones after it, and a link to the /courses landing page. The panel
// unmounts when the tray closes, so the list is cached per page load.

let cache: QaCourseSummary[] | null = null;

type ListState = { status: 'loading' } | { status: 'ready'; courses: QaCourseSummary[] } | { status: 'error' };

const CourseCard: React.FC<{ course: QaCourseSummary; onNavigate: () => void }> = ({ course, onNavigate }) => (
  <Link
    to={`/courses/${course.slug}`}
    onClick={onNavigate}
    className="group flex flex-col h-full rounded-xl border border-ld-frost bg-white overflow-hidden no-underline transition-colors hover:border-ld-violet/50"
  >
    <div className="relative aspect-[16/9] bg-ld-lilac flex items-center justify-center overflow-hidden">
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
      ) : (
        <QaCourseIcon size={44} />
      )}
    </div>
    <div className="flex flex-col flex-1 p-3.5">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-violet">{QA_COURSE_LEVEL_LABEL[course.level]}</span>
      <span className="mt-1 text-sm font-semibold leading-snug line-clamp-2 text-ld-onyx group-hover:text-ld-violet transition-colors">{course.title}</span>
      <span className="mt-auto pt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ld-steel">
        <span className="inline-flex items-center gap-1"><Layers size={11} /> {course.moduleCount} modul · {course.articleCount + course.missionCount} lesson</span>
        <span className="inline-flex items-center gap-1"><Clock size={11} /> ±{course.estimatedHours} jam</span>
      </span>
    </div>
  </Link>
);

const ComingSoonCard: React.FC<(typeof COMING_SOON)[number]> = ({ level, title }) => (
  <div aria-disabled="true" className="flex flex-col h-full rounded-xl border border-dashed border-ld-ash bg-white/60 overflow-hidden">
    <div className="aspect-[16/9] bg-ld-cloud flex items-center justify-center">
      <QaCourseIcon size={44} className="opacity-50 grayscale" />
    </div>
    <div className="flex flex-col flex-1 p-3.5">
      <span className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-fog">{level}</span>
        <span className="text-[10px] font-medium text-ld-fog">Segera hadir</span>
      </span>
      <span className="mt-1 text-sm font-semibold leading-snug text-ld-slate">{title}</span>
    </div>
  </div>
);

const CoursesTrayPanel: React.FC<{ id: string; onNavigate: () => void }> = ({ id, onNavigate }) => {
  const [state, setState] = useState<ListState>(() => (cache ? { status: 'ready', courses: cache } : { status: 'loading' }));

  useEffect(() => {
    if (state.status !== 'loading') return;
    let cancelled = false;
    fetchCourses()
      .then((courses) => {
        cache = courses;
        if (!cancelled) setState({ status: 'ready', courses });
      })
      .catch(() => { if (!cancelled) setState({ status: 'error' }); });
    return () => { cancelled = true; };
  }, [state.status]);

  const courses = state.status === 'ready' ? state.courses : [];
  // Planned courses only fill what's left of the first 4-card row.
  const upcoming = COMING_SOON
    .filter((p) => !courses.some((c) => c.slug === p.slug))
    .slice(0, Math.max(0, 4 - courses.length));
  const cards = [
    ...courses.map((c) => ({ kind: 'course' as const, c })),
    ...upcoming.map((p) => ({ kind: 'soon' as const, p })),
  ];

  return (
    <div id={id} role="region" aria-label="Daftar QA Course" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6">
      {state.status === 'loading' && (
        <div className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-[230px] rounded-xl bg-ld-cloud animate-pulse" />)}
        </div>
      )}
      {state.status === 'error' && (
        <div className="flex items-center justify-center gap-3 py-8 text-sm text-ld-slate">
          Gagal memuat course.
          <button type="button" onClick={() => setState({ status: 'loading' })} className="px-3 py-1.5 rounded-lg bg-ld-violet text-white text-sm font-medium border-none cursor-pointer">
            Coba lagi
          </button>
        </div>
      )}
      {state.status === 'ready' && (
        <ul className="m-0 p-0 list-none grid grid-cols-4 gap-3">
          {cards.map((item) => (
            <li key={item.kind === 'course' ? item.c.id : item.p.slug}>
              {item.kind === 'course' ? <CourseCard course={item.c} onNavigate={onNavigate} /> : <ComingSoonCard {...item.p} />}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-ld-cloud px-4 py-3 text-xs text-ld-slate">
        <span>Belajar QA dari nol, gratis: materi singkat, misi praktik di QA Simulator, lalu lulus bawa portfolio.</span>
        <Link to={COURSE_PATH} onClick={onNavigate} className="inline-flex items-center gap-1 shrink-0 font-medium text-ld-violet no-underline hover:underline">
          Lihat semua course <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

export default CoursesTrayPanel;

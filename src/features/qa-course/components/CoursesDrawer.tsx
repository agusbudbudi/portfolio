import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SideDrawer from '../../../components/common/SideDrawer';
import { ArrowRight, Clock, Layers, RotateCw } from 'lucide-react';
import StatusState, { STATUS_PRIMARY } from '../../../components/common/StatusState';
import LoadErrorIllustration from '../../../components/illustration/LoadErrorIllustration';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';
import type { QaCourseSummary } from '../../../types/qaCourse';
import { QA_COURSE_LEVEL_LABEL } from '../../../types/qaCourse';
import { fetchCourses } from '../lib/courseApi';
import { COMING_SOON } from './landing/content';

// Right-side drawer listing every course (compact version of the /courses
// cards), opened from the course header's "Courses" button so a learner can
// switch courses without leaving the lesson. Mirrors QA Simulator's
// ProjectsDrawer.

type ListState = { status: 'loading' } | { status: 'ready'; courses: QaCourseSummary[] } | { status: 'error' };

const Thumb: React.FC<{ src?: string; dim?: boolean }> = ({ src, dim = false }) => (
  <div className={`relative w-[108px] shrink-0 self-stretch min-h-[96px] overflow-hidden flex items-center justify-center ${dim ? 'bg-ld-cloud' : 'bg-ld-lilac'}`}>
    {src ? (
      <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover object-left-top" loading="lazy" />
    ) : (
      <QaCourseIcon size={40} className={dim ? 'opacity-50 grayscale' : ''} />
    )}
  </div>
);

const CourseRow: React.FC<{ course: QaCourseSummary; current: boolean; onPick: () => void }> = ({ course, current, onPick }) => (
  <Link
    to={`/courses/${course.slug}`}
    onClick={onPick}
    aria-current={current ? 'page' : undefined}
    className={`group flex rounded-lg border overflow-hidden no-underline transition-colors ${
      current ? 'border-ld-violet ring-2 ring-ld-lilac bg-white' : 'border-ld-frost bg-white hover:border-ld-violet/50'
    }`}
  >
    <Thumb src={course.thumbnailUrl} />
    <div className="flex-1 min-w-0 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-violet">{QA_COURSE_LEVEL_LABEL[course.level]}</span>
        {current ? (
          <span className="text-[10px] font-medium text-ld-violet">Sedang dipelajari</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Tersedia</span>
        )}
      </div>
      <p className="m-0 mt-1 text-sm font-semibold leading-snug line-clamp-2 text-ld-onyx group-hover:text-ld-violet transition-colors">{course.title}</p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ld-steel">
        <span className="inline-flex items-center gap-1"><Layers size={11} /> {course.moduleCount} modul · {course.articleCount + course.missionCount} lesson</span>
        <span className="inline-flex items-center gap-1"><Clock size={11} /> ±{course.estimatedHours} jam</span>
      </div>
    </div>
  </Link>
);

const ComingSoonRow: React.FC<(typeof COMING_SOON)[number]> = ({ level, title }) => (
  <div aria-disabled="true" className="flex rounded-lg border border-dashed border-ld-ash bg-white/60 overflow-hidden">
    <Thumb dim />
    <div className="flex-1 min-w-0 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-fog">{level}</span>
        <span className="text-[10px] font-medium text-ld-fog">Segera hadir</span>
      </div>
      <p className="m-0 mt-1 text-sm font-semibold leading-snug text-ld-slate">{title}</p>
    </div>
  </div>
);

const CoursesDrawer: React.FC<{ open: boolean; onClose: () => void; currentSlug: string | null }> = ({ open, onClose, currentSlug }) => {
  const [state, setState] = useState<ListState>({ status: 'loading' });

  // Fetch on first open only; the list rarely changes within a session.
  useEffect(() => {
    if (!open || state.status === 'ready') return;
    let cancelled = false;
    fetchCourses()
      .then((courses) => { if (!cancelled) setState({ status: 'ready', courses }); })
      .catch(() => { if (!cancelled) setState({ status: 'error' }); });
    return () => { cancelled = true; };
  }, [open, state.status]);

  const courses = state.status === 'ready' ? state.courses : [];
  const upcoming = COMING_SOON.filter((p) => !courses.some((c) => c.slug === p.slug));

  return (
    <SideDrawer
      open={open}
      onClose={onClose}
      title="Pilih course"
      widthClassName="max-w-[440px]"
      footer={(
              <Link to="/courses#course" onClick={onClose} className="inline-flex items-center gap-1.5 text-sm font-medium text-ld-violet no-underline hover:underline">
                Lihat semua course <ArrowRight size={14} />
              </Link>
      )}
    >
              {state.status === 'loading' && [0, 1, 2].map((i) => <div key={i} className="h-[96px] rounded-lg bg-ld-cloud animate-pulse" />)}
              {state.status === 'error' && (
                <StatusState
                  compact
                  role="alert"
                  className="py-8"
                  illustration={<LoadErrorIllustration className="w-full h-auto" />}
                  title="Daftar course belum bisa dimuat"
                  message="Cek koneksi internetmu lalu coba lagi."
                  actions={(
                    <button type="button" onClick={() => setState({ status: 'loading' })} className={STATUS_PRIMARY}>
                      <RotateCw size={15} aria-hidden="true" /> Coba lagi
                    </button>
                  )}
                />
              )}
              {state.status === 'ready' && (
                <>
                  {courses.map((c) => <CourseRow key={c.id} course={c} current={c.slug === currentSlug} onPick={onClose} />)}
                  {upcoming.map((p) => <ComingSoonRow key={p.slug} {...p} />)}
                </>
              )}
    </SideDrawer>
  );
};

export default CoursesDrawer;

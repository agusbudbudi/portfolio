import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, Layers } from 'lucide-react';
import Seo from '../../../components/common/Seo';
import NotFoundSearchIllustration from '../../../components/illustration/NotFoundSearchIllustration';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';
import type { QaCourseSummary } from '../../../types/qaCourse';
import { QA_COURSE_LEVEL_LABEL } from '../../../types/qaCourse';
import { fetchCourses } from '../lib/courseApi';
import { coursePath } from '../lib/coursePath';
import { closestSlug } from '../../../lib/closestSlug';
import { cardProgressBySlug, type CardProgress } from '../lib/cardProgress';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useLearnerCourses } from '../hooks/useLearnerCourses';

const PRIMARY = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline transition-colors';
const SECONDARY = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-ld-frost bg-white text-sm font-medium text-ld-graphite no-underline hover:border-ld-violet hover:text-ld-violet transition-colors';

// Compact course row (same anatomy as the "Pilih course" drawer). The
// thumbnail is shown whole: a 16:9 box with object-contain, never cropped.
const CourseRow: React.FC<{ course: QaCourseSummary; href: string; best: boolean; progress?: CardProgress }> = ({ course, href, best, progress }) => (
  <Link
    to={href}
    className={`group flex items-center gap-3 sm:gap-4 rounded-xl border bg-white p-2.5 pr-3 no-underline transition-colors ${
      best ? 'border-ld-violet ring-2 ring-ld-lilac' : 'border-ld-frost hover:border-ld-violet/60'
    }`}
  >
    <span className="relative w-[120px] sm:w-[128px] aspect-video shrink-0 overflow-hidden rounded-lg bg-ld-lilac flex items-center justify-center">
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <QaCourseIcon size={36} />
      )}
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-ld-violet">{QA_COURSE_LEVEL_LABEL[course.level]}</span>
        {best && <span className="px-1.5 py-0.5 rounded bg-ld-violet text-[10px] font-semibold text-white">Paling mirip</span>}
        {progress?.kind === 'in-progress' && <span className="text-[10px] font-medium text-ld-graphite tabular-nums">{progress.percent}% selesai</span>}
        {progress?.kind === 'finished' && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700"><Check size={11} strokeWidth={3} aria-hidden="true" /> Lulus</span>
        )}
      </span>
      <span className="mt-1 block text-sm font-semibold leading-snug text-ld-onyx line-clamp-2 group-hover:text-ld-violet transition-colors">{course.title}</span>
      <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ld-steel">
        <span className="inline-flex items-center gap-1"><Layers size={11} aria-hidden="true" /> {course.moduleCount} modul · {course.articleCount + course.missionCount} lesson</span>
        <span className="inline-flex items-center gap-1"><Clock size={11} aria-hidden="true" /> ±{course.estimatedHours} jam</span>
      </span>
    </span>
    <ArrowRight size={16} aria-hidden="true" className="hidden lg:block shrink-0 text-ld-fog group-hover:text-ld-violet group-hover:translate-x-0.5 transition-all" />
  </Link>
);

const CourseRowSkeleton: React.FC = () => (
  <div aria-hidden="true" className="flex items-center gap-3 sm:gap-4 rounded-xl border border-ld-frost bg-white p-2.5 pr-4 animate-pulse motion-reduce:animate-none">
    <span className="block w-[120px] sm:w-[128px] aspect-video shrink-0 rounded-lg bg-ld-cloud" />
    <span className="flex-1 space-y-2">
      <span className="block h-2.5 w-16 rounded-full bg-ld-frost" />
      <span className="block h-3.5 w-3/5 rounded-full bg-ld-frost" />
      <span className="block h-2.5 w-2/5 rounded-full bg-ld-cloud" />
    </span>
  </div>
);

interface CourseNotFoundProps {
  slug: string;
  /** Page the slug was for: the suggestion button keeps it (detail, or the /selesai results page). */
  target?: 'detail' | 'selesai';
}

/**
 * /courses/:slug for a slug with no published course: says so, offers the
 * course the slug most likely meant (a typo or an old link), and lists the
 * published courses as compact rows.
 */
const CourseNotFound: React.FC<CourseNotFoundProps> = ({ slug, target = 'detail' }) => {
  const [courses, setCourses] = useState<QaCourseSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetchCourses()
      .then((list) => { if (!cancelled) setCourses(list); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);

  const token = useAdminAuthStore((s) => s.token);
  const { rows } = useLearnerCourses(token);
  const progressBySlug = token && rows ? cardProgressBySlug(rows) : new Map<string, CardProgress>();

  const suggestion = courses ? closestSlug(slug, courses) : null;
  const path = courses ? coursePath(courses) : [];
  // The suggested course leads the list; the rest keep the learning-path order.
  const ordered = suggestion ? [...path.filter((p) => p.course.id === suggestion.id), ...path.filter((p) => p.course.id !== suggestion.id)] : path;
  const shown = ordered.slice(0, 2);
  const loading = courses === null && !failed;
  const suffix = target === 'selesai' ? '/selesai' : '';

  return (
    <div className="font-ld-sans max-w-4xl mx-auto px-4 sm:px-6 pt-14 md:pt-20 pb-16">
      <Seo path={`/courses/${slug}${suffix}`} title="Course tidak ditemukan | Mentor.QA" description="Course yang kamu cari tidak tersedia atau belum dipublikasikan." noindex />

      <div className="max-w-xl mx-auto text-center">
        <NotFoundSearchIllustration className="mx-auto w-56 sm:w-64 h-auto" />
        <h1 className="m-0 mt-4 font-ld-display text-2xl sm:text-3xl font-semibold text-ld-onyx tracking-[-0.02em] text-balance">
          Course tidak ditemukan
        </h1>
        {loading ? (
          // Same height as the message (2 lines) and the buttons, so nothing
          // jumps when the suggestion comes in.
          <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
            <div className="mt-3 flex flex-col items-center gap-2 py-[3px]">
              <span className="block h-3.5 w-80 max-w-full rounded-full bg-ld-cloud" />
              <span className="block h-3.5 w-56 max-w-full rounded-full bg-ld-cloud" />
            </div>
            <div className="mt-7 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
              <span className="block h-11 sm:w-44 rounded-lg bg-ld-cloud" />
              <span className="block h-11 sm:w-52 rounded-lg bg-ld-lilac" />
            </div>
          </div>
        ) : (
          <>
            <p className="m-0 mx-auto mt-3 max-w-md text-sm sm:text-base leading-relaxed text-ld-slate text-pretty">
              {suggestion ? (
                <>Mungkin maksudmu <strong className="font-semibold text-ld-graphite">{suggestion.title}</strong>? Link yang kamu buka salah ketik atau sudah tidak dipakai.</>
              ) : (
                'Course yang kamu cari tidak tersedia atau belum dipublikasikan. Pilih salah satu course di bawah untuk mulai belajar.'
              )}
            </p>
            <div className="mt-7 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
              {suggestion ? (
                <>
                  <Link to="/courses" className={SECONDARY}><ArrowLeft size={15} /> Lihat semua course</Link>
                  <Link to={`/courses/${suggestion.slug}${suffix}`} className={PRIMARY}>Buka {suggestion.title} <ArrowRight size={15} /></Link>
                </>
              ) : (
                <Link to="/courses" className={PRIMARY}><ArrowLeft size={15} /> Lihat semua course</Link>
              )}
            </div>
          </>
        )}
      </div>

      {(loading || shown.length > 0) && (
        <section aria-labelledby="course-not-found-list" aria-busy={loading || undefined} className="mt-12 pt-8 border-t border-ld-frost">
          <h2 id="course-not-found-list" className="m-0 text-base sm:text-lg font-semibold text-ld-onyx">
            {suggestion ? 'Course yang mungkin kamu cari' : 'Course yang bisa kamu ikuti'}
          </h2>
          <p className="m-0 mt-1 text-sm text-ld-slate">Gratis, berurutan dari materi singkat sampai misi praktik di QA Simulator.</p>
          <div className="mt-5 grid gap-3 sm:gap-4 sm:grid-cols-2">
            {loading
              ? [0, 1].map((i) => <CourseRowSkeleton key={i} />)
              : shown.map(({ course }) => (
                <CourseRow
                  key={course.id}
                  course={course}
                  href={`/courses/${course.slug}`}
                  best={course.id === suggestion?.id}
                  progress={progressBySlug.get(course.slug)}
                />
              ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default CourseNotFound;

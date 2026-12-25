import React, { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CloudOff, ListTree, Loader2, RotateCw } from 'lucide-react';
import { useCourse } from '../hooks/useCourse';
import { useCheckpointPopup } from '../hooks/useCheckpointPopup';
import { useReadingProgress } from '../hooks/useReadingProgress';
import ReadingProgressBar from './ReadingProgressBar';
import { addPendingArticle } from '../lib/courseApi';
import type { Lesson } from '../lib/courseOutline';
import CourseOutline from './CourseOutline';
import SideDrawer from '../../../components/common/SideDrawer';
import { useLessonCelebrationStore } from '../store/useLessonCelebrationStore';
import LessonLinkCard from './LessonLinkCard';
import CourseLoginModal from './CourseLoginModal';
import { COURSE_LOGIN_BENEFITS } from '../lib/loginBenefits';
import LockIllustration from '../../qa-simulator/components/LockIllustration';
import GoogleSignInButton from '../../../components/common/GoogleSignInButton';
import CourseSequenceLockModal from './CourseSequenceLockModal';
import CourseLessonSkeleton from './CourseLessonSkeleton';

interface CourseLessonModeProps {
  courseSlug: string;
  articleId: string;
  /** Title, meta row and thumbnail: always shown. */
  head: React.ReactNode;
  /** The article body; replaced by a lock card when the lesson isn't open yet. */
  children: React.ReactNode;
  /** Attachment + tags under the body; hidden while the lesson is locked. */
  extras?: React.ReactNode;
}

/**
 * ← / → on a lesson: previous lesson / the main button (Lanjut, Selesai &
 * lanjut). Ignored while typing, with a modifier key, or while a dialog
 * (login, order lock, outline, feedback) is open.
 */
const LessonShortcuts: React.FC<{ onPrev?: () => void; onNext?: () => void }> = ({ onPrev, onNext }) => {
  const handle = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector('[aria-modal="true"]')) return;
    const run = e.key === 'ArrowLeft' ? onPrev : onNext;
    if (!run) return;
    e.preventDefault();
    run();
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => handle(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
};

const BackLink: React.FC<{ to: string; label: string }> = ({ to, label }) => (
  <Link to={to} className="inline-flex items-center gap-1.5 text-sm text-ld-slate hover:text-ld-violet no-underline mb-6">
    <ArrowLeft size={15} /> {label}
  </Link>
);

/**
 * Layout for an article opened from a course (?course=slug). Desktop (lg+):
 * two columns, a sticky course sidebar (progress + module outline) on the
 * left and the article on the right. Smaller screens: one column with a
 * position card whose Outline button opens the outline as a drawer. Both end
 * with a sticky Prev / Selesai & lanjut bar.
 */
const CourseLessonMode: React.FC<CourseLessonModeProps> = ({ courseSlug, articleId, head, children, extras }) => {
  const navigate = useNavigate();
  const { course, lessons, completion, loggedIn, progressLoaded, setArticleDone, state, checkpoints, submitFeedback } = useCourse(courseSlug);
  const { popup: feedbackPopup, openCheckpoint } = useCheckpointPopup({ course, lessons, checkpoints, loggedIn, progressLoaded, submitFeedback });
  // ?feedback=<checkpoint id> (from the dashboard's "Kasih feedback" chip)
  // opens that checkpoint once progress is in, then drops the param.
  const [searchParams, setSearchParams] = useSearchParams();
  const feedbackParam = searchParams.get('feedback');
  useEffect(() => {
    if (!feedbackParam || !progressLoaded) return;
    if (checkpoints.some((c) => c.item.id === feedbackParam && c.flow && c.reached)) openCheckpoint(feedbackParam);
    setSearchParams((prev) => { const next = new URLSearchParams(prev); next.delete('feedback'); return next; }, { replace: true });
  }, [feedbackParam, progressLoaded, checkpoints, openCheckpoint, setSearchParams]);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const closeOutline = useCallback(() => setOutlineOpen(false), []);
  const [loginFor, setLoginFor] = useState<Lesson | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const celebrate = useLessonCelebrationStore((s) => s.show);
  // Reading progress of the article body (line under the header + minutes left).
  const [bodyEl, setBodyEl] = useState<HTMLDivElement | null>(null);
  const readPercent = useReadingProgress(bodyEl);

  const current = lessons.find((l) => l.item.kind === 'article' && l.item.articleId === articleId);

  // Until progress is in, every lesson past the first looks locked: hold the
  // body back (no flash of a locked lesson) but show the article head.
  if (state.status === 'loading' || (state.status === 'ready' && !progressLoaded)) {
    return <CourseLessonSkeleton head={head} />;
  }
  // Course missing/unpublished, or this article isn't in it: plain article.
  if (!course || !current) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-8 md:pt-10">
        <BackLink to="/qa-library" label="Kembali ke QA Library" />
        {head}
        {children}
        {extras}
      </div>
    );
  }

  // A locked lesson's predecessor can be locked too; never offer a dead end.
  const prevCandidate = lessons.slice(0, current.index).reverse().find((l) => l.available);
  const prev = prevCandidate?.lock === 'sequence' ? undefined : prevCandidate;
  const next = lessons.slice(current.index + 1).find((l) => l.available);
  const loginGated = current.lock === 'login';
  // Opened by URL before finishing the lessons in front of it.
  const sequenceLocked = current.lock === 'sequence';
  const frontier = lessons.find((l) => l.isNext);

  const go = (lesson: Lesson) => {
    if (lesson.lock === 'login') { setLoginFor(lesson); return; }
    navigate(lesson.href);
  };

  const finishAndContinue = async () => {
    setSaveError(null);
    // Guest finishing lesson 1: remember it, it syncs right after login.
    if (!loggedIn && current.item.kind === 'article') addPendingArticle(course.slug, current.item.articleId);
    if (loggedIn && !current.done) {
      setSaving(true);
      const ok = await setArticleDone(articleId, true);
      setSaving(false);
      if (!ok) { setSaveError('save_failed'); return; }
    }
    // Newly finished by a learner: celebrate on the next page (toast).
    if (loggedIn && !current.done && next) {
      const moduleLessons = lessons.filter((l) => l.moduleIndex === current.moduleIndex && l.available);
      const moduleDone = moduleLessons.every((l) => l === current || l.done);
      celebrate({
        kind: moduleDone ? 'module' : 'lesson',
        lessonTitle: current.title,
        moduleIndex: current.moduleIndex,
        moduleTitle: current.moduleTitle,
        done: Math.min(completion.done + 1, completion.total),
        total: completion.total,
      });
    }
    // The next lesson was locked only because this one wasn't done; finishing
    // it here is exactly what unlocks it, so follow it directly.
    if (next) {
      if (next.lock === 'login') { setLoginFor(next); return; }
      navigate(next.href);
      return;
    }
    // Last lesson: the graduation page checks completion itself.
    navigate(completion.allDone || !loggedIn ? `/courses/${course.slug}/selesai` : `/courses/${course.slug}`);
  };

  const locked = sequenceLocked || loginGated;
  const showAction = !locked;
  const readingMinutes = current.item.kind === 'article' ? course.articles[current.item.articleId]?.readingTimeMinutes ?? 0 : 0;
  const minutesLeft = Math.ceil(readingMinutes * (1 - readPercent / 100));
  const timeLeft = locked || !readingMinutes ? null : readPercent >= 98 ? 'Selesai dibaca' : `± ${Math.max(1, minutesLeft)} menit lagi`;
  // Learners see their real progress; guests (nothing saved) their position.
  const barPercent = loggedIn ? completion.percent : Math.round(((current.index + 1) / lessons.length) * 100);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
      <LessonShortcuts
        onPrev={prev ? () => go(prev) : undefined}
        onNext={showAction && !saving ? () => { void finishAndContinue(); } : undefined}
      />
      {/* Reading progress of this lesson, along the bottom edge of the course header */}
      {!locked && bodyEl && <ReadingProgressBar target={bodyEl} />}
      {/* Desktop course sidebar */}
      <aside className="hidden lg:block" aria-label={`Outline ${course.title}`}>
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6 pr-1">
          <Link to={`/courses/${course.slug}`} className="inline-flex items-center gap-1.5 text-sm text-ld-slate hover:text-ld-violet no-underline">
            <ArrowLeft size={15} /> Kembali ke course
          </Link>
          <p className="m-0 mt-5 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">QA Course</p>
          <p className="m-0 mt-1 text-lg font-semibold text-ld-onyx leading-snug">{course.title}</p>
          {loggedIn ? (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-ld-slate mb-1.5">
                <span>Progress</span><span className="tabular-nums">{completion.done}/{completion.total} selesai</span>
              </div>
              <div className="h-1.5 rounded-full bg-ld-frost overflow-hidden" role="progressbar" aria-valuenow={completion.percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-ld-violet transition-all" style={{ width: `${completion.percent}%` }} />
              </div>
            </div>
          ) : (
            // Guests: nothing is saved, so show their position and why to log in.
            <div className="mt-3 rounded-lg bg-ld-cloud px-3 py-2.5">
              <p className="m-0 text-xs text-ld-slate tabular-nums">Lesson {current.index + 1} dari {lessons.length}</p>
              <button
                type="button"
                onClick={() => setLoginFor(current)}
                className="mt-1 p-0 border-none bg-transparent text-left text-xs font-medium text-ld-violet cursor-pointer hover:underline"
              >
                Login supaya progress tersimpan
              </button>
            </div>
          )}
          <div className="mt-5">
            <CourseOutline
              course={course}
              lessons={lessons}
              variant="compact"
              activeIndex={current.index}
              onLocked={setLoginFor}
              checkpoints={checkpoints}
              onOpenCheckpoint={openCheckpoint}
            />
          </div>
        </div>
      </aside>

      <div className="min-w-0 max-w-3xl">
        {/* Small screens: back link + position card with the outline drawer */}
        <div className="lg:hidden">
          <BackLink to={`/courses/${course.slug}`} label="Kembali ke course" />
        </div>
        <div className="lg:hidden flex flex-wrap items-center justify-between gap-3 mb-6 px-4 py-3 rounded-xl border border-ld-frost bg-ld-cloud/60">
          <div className="min-w-0">
            <Link to={`/courses/${course.slug}`} className="block text-[11px] font-semibold uppercase tracking-widest text-ld-violet no-underline truncate">
              {course.title}
            </Link>
            <p className="m-0 mt-0.5 text-xs text-ld-slate">
              Modul {current.moduleIndex + 1}: {current.moduleTitle} · Lesson {current.index + 1} dari {lessons.length}
              {timeLeft && <> · <span className="tabular-nums">{readingMinutes} menit baca</span></>}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOutlineOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer hover:border-ld-violet"
          >
            <ListTree size={15} /> Outline
          </button>
        </div>
        <p className="hidden lg:block m-0 mb-3 text-xs font-medium text-ld-steel">
          Modul {current.moduleIndex + 1}: {current.moduleTitle} · Lesson {current.index + 1} dari {lessons.length}
          {timeLeft && <span className="text-ld-fog"> · <span className="tabular-nums">{timeLeft}</span></span>}
        </p>

        {head}

        {sequenceLocked ? (
          <section aria-labelledby="lesson-sequence-title" className="relative overflow-hidden rounded-2xl border border-ld-frost bg-white">
            {/* Faded preview lines: hints there is a lesson waiting once the previous one is done */}
            <div aria-hidden="true" className="px-6 sm:px-10 pt-7 space-y-2.5 [mask-image:linear-gradient(to_bottom,black,transparent)]">
              <div className="h-3 w-2/3 rounded-full bg-ld-cloud" />
              <div className="h-3 w-full rounded-full bg-ld-cloud" />
              <div className="h-3 w-5/6 rounded-full bg-ld-cloud" />
            </div>
            <div className="relative px-6 sm:px-10 pb-8 -mt-2 text-center">
              <LockIllustration className="mx-auto w-24 h-auto" />
              <p className="m-0 mt-3 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">
                Lesson {current.index + 1} dari {lessons.length}
              </p>
              <h2 id="lesson-sequence-title" className="m-0 mt-1.5 text-xl sm:text-2xl font-semibold text-ld-onyx text-balance">
                Lesson ini belum terbuka
              </h2>
              <p className="m-0 mx-auto mt-2 max-w-md text-sm leading-relaxed text-ld-slate text-pretty">
                Course ini dibuka berurutan. Selesaikan lesson di bawah dulu, lalu klik <strong className="font-semibold text-ld-graphite">Selesai &amp; lanjut</strong> di akhir lesson itu.
              </p>
              {frontier ? (
                <LessonLinkCard lesson={frontier} showNumber action="Buka" className="mx-auto mt-6 max-w-lg" />
              ) : (
                <Link
                  to={`/courses/${course.slug}`}
                  className="mt-6 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium no-underline"
                >
                  Lihat outline course <ArrowRight size={15} />
                </Link>
              )}
            </div>
          </section>
        ) : loginGated ? (
          <section aria-labelledby="lesson-login-title" className="relative overflow-hidden rounded-2xl border border-ld-frost bg-white">
            {/* Faded preview lines: hints there is a lesson waiting behind the login */}
            <div aria-hidden="true" className="px-6 sm:px-10 pt-7 space-y-2.5 [mask-image:linear-gradient(to_bottom,black,transparent)]">
              <div className="h-3 w-2/3 rounded-full bg-ld-cloud" />
              <div className="h-3 w-full rounded-full bg-ld-cloud" />
              <div className="h-3 w-5/6 rounded-full bg-ld-cloud" />
            </div>
            <div className="relative px-6 sm:px-10 pb-8 -mt-2 text-center">
              <LockIllustration className="mx-auto w-24 h-auto" />
              <p className="m-0 mt-3 text-[11px] font-semibold uppercase tracking-widest text-ld-violet">
                Lesson {current.index + 1} dari {lessons.length}
              </p>
              <h2 id="lesson-login-title" className="m-0 mt-1.5 text-xl sm:text-2xl font-semibold text-ld-onyx text-balance">
                Login untuk lanjut belajar
              </h2>
              <p className="m-0 mx-auto mt-2 max-w-md text-sm leading-relaxed text-ld-slate text-pretty">
                Lesson pertama bisa dibaca tanpa login. Login gratis supaya progress-mu tersimpan.
              </p>
              <ul className="m-0 mx-auto mt-5 p-0 max-w-sm list-none space-y-2 text-left">
                {COURSE_LOGIN_BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-ld-graphite">
                    <span className="mt-0.5 flex items-center justify-center w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 shrink-0">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              <div className="mx-auto mt-6 max-w-xs">
                <GoogleSignInButton onSuccess={() => setLoginFor(null)} />
              </div>
            </div>
          </section>
        ) : <div ref={setBodyEl}>{children}</div>}

        {!locked && extras}

        {/* Sticky lesson navigation: course progress along the top edge,
            previous lesson, what comes next, and the main action. */}
        <div className="sticky bottom-0 z-30 mt-10 -mx-4 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-white/95 backdrop-blur border-t border-ld-frost">
          <div
            className="absolute inset-x-0 -top-px h-0.5 bg-transparent"
            role="progressbar"
            aria-label={loggedIn ? 'Progress course' : 'Posisi di course'}
            aria-valuenow={barPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full bg-ld-violet transition-[width] duration-500" style={{ width: `${barPercent}%` }} />
          </div>
          <div className="flex items-center gap-3">
            {prev ? (
              <button
                type="button"
                onClick={() => go(prev)}
                aria-label={`Lesson sebelumnya: ${prev.title}`}
                aria-keyshortcuts="ArrowLeft"
                title={`${prev.title} (←)`}
                className="inline-flex items-center justify-center gap-1.5 w-11 h-11 sm:w-auto sm:h-auto sm:px-3 sm:py-2.5 shrink-0 rounded-lg border border-ld-frost bg-white text-sm text-ld-graphite cursor-pointer hover:border-ld-violet hover:text-ld-violet transition-colors"
              >
                <ArrowLeft size={16} className="shrink-0" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>
            ) : null}
            {showAction ? (
              <>
                <div className="min-w-0 flex-1 text-right sm:text-left sm:pl-2">
                  <p className="m-0 text-[11px] font-medium text-ld-steel">
                    {next ? (next.kind === 'mission' ? 'Misi berikutnya' : 'Berikutnya') : 'Lesson terakhir'}
                    <span className="hidden sm:inline tabular-nums"> · {current.index + 1}/{lessons.length}</span>
                  </p>
                  <p className="m-0 mt-0.5 text-sm font-medium text-ld-graphite truncate">
                    {next ? next.title : 'Halaman kelulusan'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={finishAndContinue}
                  disabled={saving}
                  aria-keyshortcuts="ArrowRight"
                  title="Pintasan: →"
                  className="inline-flex items-center justify-center gap-1.5 h-11 px-4 sm:px-5 shrink-0 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer disabled:opacity-70 disabled:cursor-wait transition-colors"
                >
                  {saving ? (
                    <><Loader2 size={15} className="animate-spin" /> Menyimpan…</>
                  ) : (
                    <>
                      {current.done ? <Check size={15} /> : null}
                      {next ? (current.done || !loggedIn ? 'Lanjut' : 'Selesai & lanjut') : 'Selesaikan course'}
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </>
            ) : (
              <p className="m-0 flex-1 text-right text-xs text-ld-steel tabular-nums">Lesson {current.index + 1} dari {lessons.length}</p>
            )}
          </div>
          {saveError && (
            <div role="alert" className="mt-3 flex items-start sm:items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
              <CloudOff size={16} className="shrink-0 mt-0.5 sm:mt-0 text-red-600" aria-hidden="true" />
              <p className="m-0 flex-1 text-xs sm:text-[13px] leading-snug text-red-800">
                <strong className="font-semibold">Progress belum tersimpan.</strong> Cek koneksi internetmu, lalu coba lagi. Lesson ini belum ditandai selesai.
              </p>
              <button
                type="button"
                onClick={finishAndContinue}
                disabled={saving}
                className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-red-200 bg-white text-xs font-semibold text-red-700 cursor-pointer hover:bg-red-100 disabled:opacity-60 disabled:cursor-wait transition-colors"
              >
                <RotateCw size={13} className={saving ? 'animate-spin' : ''} aria-hidden="true" /> Coba lagi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Outline on small screens: the shared SideDrawer (focus trap, Esc, scroll lock) */}
      <SideDrawer
        open={outlineOpen}
        onClose={closeOutline}
        eyebrow="Outline course"
        title={course.title}
        widthClassName="sm:max-w-sm"
        panelClassName="bg-white"
        bodyClassName="px-4 py-5"
      >
          <CourseOutline
            course={course}
            lessons={lessons}
            variant="compact"
            activeIndex={current.index}
            onLocked={(l) => { setOutlineOpen(false); setLoginFor(l); }}
            onNavigate={() => setOutlineOpen(false)}
            checkpoints={checkpoints}
            onOpenCheckpoint={(id) => { setOutlineOpen(false); openCheckpoint(id); }}
          />
      </SideDrawer>

      {!locked && feedbackPopup}

      {loginFor?.lock === 'sequence' && (() => {
        const required = lessons.find((l) => l.isNext);
        return (
          <CourseSequenceLockModal
            courseTitle={course.title}
            lessonTitle={loginFor.title}
            requiredTitle={required?.title}
            onClose={() => setLoginFor(null)}
            onGo={() => {
              setLoginFor(null);
              // Already on it (e.g. clicked a later lesson in the sidebar): just close.
              if (required && required !== current) navigate(required.href);
            }}
          />
        );
      })()}
      {loginFor && loginFor.lock !== 'sequence' && (
        <CourseLoginModal
          courseTitle={course.title}
          lessonTitle={loginFor === current ? undefined : loginFor.title}
          onClose={() => setLoginFor(null)}
          onLoggedIn={() => {
            const target = loginFor;
            setLoginFor(null);
            if (target !== current) navigate(target.href);
          }}
        />
      )}
    </div>
  );
};

export default CourseLessonMode;

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Circle, Clock, Copy, Globe, Lock } from 'lucide-react';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../../components/common/StatusState';
import { LearningListSkeleton } from '../../admin/components/shared/DashboardSkeletons';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import DashboardCard from '../../admin/components/shared/DashboardCard';
import DashboardBanner from '../../admin/components/shared/DashboardBanner';
import { CARD_ACTION_PRIMARY, CARD_ACTION_SECONDARY } from '../../admin/components/shared/DashboardCardHeader';
import { QaCourseIcon } from '../../../components/illustration/ProductIcons';
import { QA_COURSE_LEVEL_LABEL } from '../../../types/qaCourse';
import { courseCompletion, nextLesson } from '../lib/courseOutline';
import type { LearnerCourse } from '../lib/heroCourse';
import { courseProjectId, courseStage, doneAheadNote, lessonMix, pendingFeedback, sortDashboardCourses, suggestedCourseId } from '../lib/dashboardCourses';
import { useLearnerCourses } from '../hooks/useLearnerCourses';
import { useLearnerSimulator } from '../../qa-simulator/hooks/useLearnerSimulator';
import { apiSetSimulatorShare, simulatorShareUrl } from '../../qa-simulator/lib/simulatorApi';
import { confirmAction } from '../../../store/useConfirmStore';
import { FeedbackIcon } from '../../../components/illustration/ProductIcons';
import { COMING_SOON } from './landing/content';
import CourseBannerIllustration from './CourseBannerIllustration';
import { CourseLevelIcon } from '../../../components/illustration/CourseLevelIcons';
import SolidCheckIcon from '../../../components/common/SolidCheckIcon';
import SuggestedNextIcon from '../../../components/illustration/SuggestedNextIcon';
import { track } from '../../../lib/analytics';
import { useIsMobileSheet } from '../../../hooks/useMediaQuery';
import { stepGridClass } from '../../admin/components/shared/stepGrid';

const LEVEL_STYLE = {
  beginner: 'bg-emerald-50 text-emerald-700',
  intermediate: 'bg-amber-50 text-amber-700',
  advanced: 'bg-rose-50 text-rose-700',
} as const;

type ClickTarget = 'module' | 'cta' | 'thumbnail' | 'title' | 'portfolio' | 'copy_link' | 'feedback' | 'share_enable';
const trackClick = (course: LearnerCourse['course'], target: ClickTarget) =>
  track('dashboard_course_clicked', { course: course.slug, target });

const FeedbackChipSlot: React.FC<{ row: LearnerCourse }> = ({ row }) => (
  pendingFeedback(row) ? <div className="mt-3"><FeedbackChip row={row} /></div> : null
);

/** "Kasih feedback" chip for a checkpoint the learner reached but skipped (Honey = feedback). */
const FeedbackChip: React.FC<{ row: LearnerCourse }> = ({ row }) => {
  const pending = pendingFeedback(row);
  if (!pending) return null;
  return (
    <Link
      target="_blank"
      rel="noopener noreferrer"
      to={pending.href}
      onClick={() => trackClick(row.course, 'feedback')}
      className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border border-ld-butter bg-ld-cream text-xs font-semibold text-ld-honey-deep no-underline hover:border-ld-honey transition-colors focus-visible:outline-2 focus-visible:outline-ld-honey"
    >
      <FeedbackIcon size={20} tile={false} /> Kasih feedback, 1 menit
    </Link>
  );
};

/** Full card for a course in progress or not started yet. */
const CourseCard: React.FC<{ row: LearnerCourse; suggested: boolean }> = ({ row: { course, lessons, feedback }, suggested }) => {
  const completion = courseCompletion(lessons);
  const started = completion.done > 0;
  const target = nextLesson(lessons);
  const ctaHref = started && target ? target.href : `/courses/${course.slug}`;
  const ctaLabel = started ? 'Lanjutkan' : 'Mulai';
  // Phones: module list folded by default (cards get long); always open from sm.
  const [modulesOpen, setModulesOpen] = useState(false);
  const isPhone = useIsMobileSheet();
  const modulesHidden = isPhone && !modulesOpen;

  return (
    <div className={`group rounded-xl border overflow-hidden ${suggested ? 'border-ld-violet/40' : 'border-ld-frost'}`}>
      {/* Header strip, same pattern as the QA Simulator tab. */}
      {/* Wraps on narrow screens so the suggested badge drops to its own line
          instead of cutting off the lesson count. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3.5 py-2.5 bg-ld-cloud/60 border-b border-ld-frost">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${LEVEL_STYLE[course.level]}`}>{QA_COURSE_LEVEL_LABEL[course.level]}</span>
          <span className="text-xs text-ld-ash shrink-0">|</span>
          <span className="inline-flex items-center gap-1 text-xs text-ld-slate truncate"><Clock size={12} className="shrink-0" /> ±{course.estimatedHours} jam · {lessons.length} lesson</span>
        </div>
        {suggested && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-ld-lilac text-ld-violet shrink-0">
            <SuggestedNextIcon size={15} /> Disarankan berikutnya
          </span>
        )}
      </div>

      <div className="flex flex-col md:flex-row">
        <div className="flex-1 min-w-0 p-3.5 md:p-4">
          <div className="flex items-center gap-3">
            {/* On phones the full-width thumbnail right above already shows the level. */}
            <CourseLevelIcon level={course.level} size={48} className={`shrink-0 ${course.thumbnailUrl ? 'hidden md:block' : ''}`} />
            <div className="min-w-0">
              <Link target="_blank" rel="noopener noreferrer" to={`/courses/${course.slug}`} onClick={() => trackClick(course, 'title')} className="text-base font-semibold leading-snug text-ld-onyx no-underline hover:text-ld-violet">{course.title}</Link>
              <p className="m-0 mt-0.5 text-xs text-ld-steel line-clamp-2 sm:line-clamp-1">{course.description}</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-ld-slate">{completion.done}/{completion.total} lesson selesai</span>
              <span className="font-semibold text-ld-violet tabular-nums">{completion.percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-ld-frost overflow-hidden">
              <div className="h-full rounded-full bg-ld-violet transition-all" style={{ width: `${completion.percent}%` }} />
            </div>
          </div>

          <FeedbackChipSlot row={{ course, lessons, feedback }} />

          <button
            type="button"
            onClick={() => setModulesOpen((o) => !o)}
            aria-expanded={modulesOpen}
            aria-controls={`modules-${course.id}`}
            className="sm:hidden mt-4 w-full h-10 px-3 rounded-lg border border-ld-frost bg-white flex items-center justify-between text-sm font-medium text-ld-graphite cursor-pointer"
          >
            {modulesOpen ? 'Sembunyikan modul' : `Lihat ${course.modules.length} modul`}
            <ChevronDown size={16} className={`text-ld-slate transition-transform duration-300 ease-out motion-reduce:transition-none ${modulesOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Height animates via grid rows 0fr → 1fr (no fixed max-height), with a
              fade; always open from sm. Folded content is inert (no hidden tab stops). */}
          <div
            id={`modules-${course.id}`}
            inert={modulesHidden}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none sm:grid-rows-[1fr] sm:opacity-100 ${modulesOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
          <div className="min-h-0 max-sm:overflow-hidden max-sm:-mx-0.5 max-sm:px-0.5">
          <ol className={`m-0 px-0 pt-2.5 sm:pt-4 pb-0.5 list-none ${stepGridClass(course.modules.length)}`}>
            {course.modules.map((mod, mi) => {
              const moduleLessons = lessons.filter((l) => l.moduleIndex === mi);
              const done = moduleLessons.filter((l) => l.done).length;
              const complete = moduleLessons.length > 0 && done === moduleLessons.length;
              // Locked = no lesson in the module can be opened yet.
              const locked = !complete && moduleLessons.length > 0 && moduleLessons.every((l) => l.lock !== null);
              // Module's own entry: its next unfinished lesson, else its first open lesson.
              const open = moduleLessons.filter((l) => l.available && l.lock === null);
              const moduleHref = (open.find((l) => l.isNext) ?? open[0])?.href;
              const cardClass = `rounded-lg border px-3 py-2.5 flex items-center gap-2.5 ${complete ? 'border-emerald-200 bg-emerald-50/50' : 'border-ld-frost'}`;
              const body = (
                <>
                  {complete ? (
                    <SolidCheckIcon size={17} aria-label="Selesai" />
                  ) : locked ? (
                    <Lock size={16} className="text-ld-ash shrink-0" aria-label="Terkunci" />
                  ) : (
                    <Circle size={17} className="text-ld-ash shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-[10px] font-semibold uppercase tracking-widest text-ld-fog">Modul {mi + 1}</p>
                    <p className="m-0 text-sm font-medium text-ld-onyx truncate">{mod.title}</p>
                    {locked && done > 0 ? (
                      // Done ahead of the course order (e.g. the mission was finished in
                      // the Simulator): say so, so "locked" + a count isn't confusing.
                      <p className="m-0 mt-0.5 text-[11px] font-medium text-emerald-700 truncate">{doneAheadNote(moduleLessons)}</p>
                    ) : (
                      <p className="m-0 mt-0.5 text-[11px] text-ld-slate truncate">{lessonMix(moduleLessons)}</p>
                    )}
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-ld-slate">{done}/{moduleLessons.length}</span>
                </>
              );
              return (
                <li key={mod.id}>
                  {locked || !moduleHref ? (
                    <div className={cardClass}>{body}</div>
                  ) : (
                    <Link
            target="_blank"
            rel="noopener noreferrer"
                      to={moduleHref}
                      onClick={() => trackClick(course, 'module')}
                      className={`${cardClass} no-underline transition-colors hover:border-ld-violet/50 hover:bg-ld-cloud/60 focus-visible:outline-2 focus-visible:outline-ld-violet`}
                    >
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
          </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-ld-frost/70 flex items-center justify-between gap-3">
            {started && target ? (
              <div className="min-w-0">
                <p className="m-0 text-[11px] text-ld-slate">Berikutnya</p>
                <p className="m-0 text-sm font-medium text-ld-onyx truncate">{target.title}</p>
                {target.meta && <p className="m-0 text-xs text-ld-slate truncate">{target.kind === 'mission' ? 'Misi simulator' : 'Artikel'} · {target.meta}</p>}
              </div>
            ) : (
              <span className="text-xs text-ld-slate">Belum dimulai · {lessonMix(lessons)}</span>
            )}
            <Link target="_blank" rel="noopener noreferrer" to={ctaHref} onClick={() => trackClick(course, 'cta')} className={`${CARD_ACTION_PRIMARY} shrink-0`}>
              {ctaLabel} <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {course.thumbnailUrl && (
          // Course thumbnail: top on narrow screens, left panel from md up
          // (same placement as the QA Simulator tab's phone preview). Kept
          // 16:9 uncropped since the title and photo sit at opposite ends.
          <Link
            target="_blank"
            rel="noopener noreferrer"
            to={`/courses/${course.slug}`}
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => trackClick(course, 'thumbnail')}
            className="order-first shrink-0 md:w-[38%] lg:w-[34%] md:p-3 bg-ld-cloud/60 border-b md:border-b-0 md:border-r border-ld-frost"
          >
            <div className="overflow-hidden md:rounded-lg md:border md:border-ld-frost">
              <img
                src={course.thumbnailUrl}
                alt=""
                loading="lazy"
                className="block w-full aspect-video object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </Link>
        )}
      </div>
    </div>
  );
};

/**
 * Compact row for a finished course: result, portfolio and its share link.
 * The portfolio lives on the simulator project behind the course's missions;
 * when it is still private, "Aktifkan link publik" turns sharing on (after a
 * confirm) and copies the new link right away.
 */
const FinishedCourseRow: React.FC<{ row: LearnerCourse; projectId: string | null; initialShareId: string | null }> = ({ row, projectId, initialShareId }) => {
  const { course, lessons } = row;
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const completion = courseCompletion(lessons);
  // Local copy so the row updates right after enabling (the cache refetches later).
  const [enabledShareId, setEnabledShareId] = useState<string | null>(null);
  const shareId = enabledShareId ?? initialShareId;
  const [enabling, setEnabling] = useState(false);
  const shareUrl = projectId && shareId ? simulatorShareUrl(projectId, shareId) : null;

  const copyUrl = async (url: string, okMessage: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showSnackbar(okMessage, 'success');
    } catch {
      showSnackbar('Link aktif, tapi gagal disalin. Buka portfolio untuk menyalinnya.', 'error');
    }
  };

  const enableShare = async () => {
    if (!projectId || !token) return;
    const ok = await confirmAction({
      title: 'Jadikan portfolio publik?',
      description: 'Siapa pun yang punya link bisa melihat portfolio course ini. Kamu bisa mematikannya lagi di halaman portfolio.',
      confirmLabel: 'Aktifkan & salin link',
      variant: 'info',
      icon: 'info',
    });
    if (!ok) return;
    trackClick(course, 'share_enable');
    setEnabling(true);
    try {
      const record = await apiSetSimulatorShare(projectId, true, token);
      if (!record.shareId) throw new Error('Link publik belum tersedia.');
      setEnabledShareId(record.shareId);
      await copyUrl(simulatorShareUrl(projectId, record.shareId), 'Link publik aktif dan tersalin.');
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Gagal mengaktifkan link publik.', 'error');
    } finally {
      setEnabling(false);
    }
  };

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 flex flex-wrap items-center gap-3">
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt="" loading="lazy" className="w-24 aspect-video rounded-md object-cover border border-ld-frost shrink-0 self-start" />
      ) : (
        <CourseLevelIcon level={course.level} size={40} className="shrink-0 self-start" />
      )}
      <div className="min-w-0 flex-1 basis-36 self-start">
        <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
          <SolidCheckIcon size={13} /> Selesai · {completion.done}/{completion.total} lesson
        </p>
        <p className="m-0 mt-0.5 text-sm font-semibold text-ld-onyx truncate">{course.title}</p>
        {projectId && !shareUrl && <p className="m-0 mt-0.5 text-xs text-ld-slate">Portfolio masih privat. Aktifkan link publik untuk membagikannya.</p>}
        <FeedbackChipSlot row={row} />
      </div>
      {/* Phones: "Lihat hasil" full width on top, the secondary actions share
          the row below. From sm up: one row on the right. */}
      <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
        {shareUrl ? (
          <button type="button" onClick={() => { trackClick(course, 'copy_link'); void copyUrl(shareUrl, 'Link portfolio tersalin.'); }} className={`${CARD_ACTION_SECONDARY} flex-1 sm:flex-none justify-center`}>
            <Copy size={14} /> Salin link
          </button>
        ) : projectId && (
          <button type="button" onClick={enableShare} disabled={enabling} className={`${CARD_ACTION_SECONDARY} flex-1 sm:flex-none justify-center disabled:opacity-60`}>
            <Globe size={14} /> {enabling ? 'Mengaktifkan…' : 'Aktifkan link publik'}
          </button>
        )}
        {projectId && (
          <Link target="_blank" rel="noopener noreferrer" to={`/qa-simulator/${projectId}/portfolio`} onClick={() => trackClick(course, 'portfolio')} className={`${CARD_ACTION_SECONDARY} flex-1 sm:flex-none justify-center`}>
            Lihat portfolio
          </Link>
        )}
        <Link target="_blank" rel="noopener noreferrer" to={`/courses/${course.slug}/selesai`} onClick={() => trackClick(course, 'cta')} className={`${CARD_ACTION_PRIMARY} basis-full sm:basis-auto order-first sm:order-none justify-center`}>
          Lihat hasil <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
};

// Every link opens in a new tab so the dashboard stays put (the learner
// cache refreshes when this tab regains focus, see swrCache).
// Dashboard menu "QA Course": the learner's courses in progress first (each a
// jump to its next lesson), then the ones to start (easiest suggested), then
// finished ones as compact rows with their portfolio, then what's coming.
const CourseDashboardTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const { rows, error } = useLearnerCourses(token);
  // Shares the dashboard cache; only used for finished courses' share links.
  const { rows: simRows } = useLearnerSimulator(token);

  const banner = (
    <DashboardBanner
      dismissKey="qa-course"
      title="Belajar QA terstruktur, lulus bawa portfolio"
      description="Baca materi singkat, praktik di QA Simulator, lalu kumpulkan hasil kerjamu jadi portfolio."
      illustration={<CourseBannerIllustration />}
    />
  );

  if (error) return <p className="text-sm text-red-500 m-0 p-4">{error}</p>;
  if (!rows) return <div className="space-y-5">{banner}<LearningListSkeleton label="Memuat course" count={3} /></div>;

  const sorted = sortDashboardCourses(rows);
  const active = sorted.filter((r) => courseStage(r.lessons) !== 'finished');
  const finished = sorted.filter((r) => courseStage(r.lessons) === 'finished');
  const suggestedId = suggestedCourseId(rows);
  const upcoming = COMING_SOON.filter((p) => !rows.some((r) => r.course.slug === p.slug));

  return (
    <div className="space-y-5">
      {banner}

      <DashboardCard
        icon={<QaCourseIcon size={44} />}
        eyebrow="QA Course"
        title="Course Saya"
        actions={<span className="text-sm text-ld-slate">{rows.length} course tersedia</span>}
      >
        {rows.length === 0 ? (
          <StatusState
            compact
            className="py-6"
            illustration={<QaCourseIcon size={56} className="mx-auto" />}
            title="Course pertama sedang disiapkan"
            message="Sambil menunggu, lihat dulu QA Course atau langsung praktik di QA Simulator."
            actions={(
              <>
                <Link target="_blank" rel="noopener noreferrer" to="/courses" className={STATUS_PRIMARY}>Lihat QA Course</Link>
                <Link target="_blank" rel="noopener noreferrer" to="/qa-simulator" className={STATUS_SECONDARY}>Coba QA Simulator</Link>
              </>
            )}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {active.map((row) => <CourseCard key={row.course.id} row={row} suggested={row.course.id === suggestedId} />)}

            {finished.length > 0 && (
              <>
                <p className="m-0 mt-2 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Sudah selesai</p>
                {finished.map((row) => {
                  const projectId = courseProjectId(row);
                  const shareId = projectId ? simRows?.find((s) => s.project.id === projectId)?.shareId ?? null : null;
                  return (
                    <FinishedCourseRow key={row.course.id} row={row} projectId={projectId} initialShareId={shareId} />
                  );
                })}
              </>
            )}
          </div>
        )}

        {upcoming.length > 0 && (
          <div className="mt-5">
            <p className="m-0 mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-ld-fog">Segera hadir</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upcoming.map((p) => (
                <div key={p.slug} className="rounded-xl border border-dashed border-ld-ash/70 bg-ld-cloud/40 px-4 py-3.5">
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white border border-ld-frost text-ld-slate">{p.level}</span>
                  <p className="m-0 mt-2 text-sm font-semibold text-ld-graphite">{p.title}</p>
                  <p className="m-0 mt-0.5 text-xs text-ld-slate">{p.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </DashboardCard>
    </div>
  );
};

export default CourseDashboardTab;

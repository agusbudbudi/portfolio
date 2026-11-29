import type { QaCourseLevel } from '../../../types/qaCourse';
import { buildCheckpoints, courseCompletion } from './courseOutline';
import type { LearnerCourse } from './heroCourse';

// Order and labels for the dashboard "QA Course" tab.

export type CourseStage = 'ongoing' | 'not-started' | 'finished';

const LEVEL_RANK: Record<QaCourseLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const STAGE_RANK: Record<CourseStage, number> = { ongoing: 0, 'not-started': 1, finished: 2 };

export function courseStage(lessons: LearnerCourse['lessons']): CourseStage {
  const c = courseCompletion(lessons);
  if (c.allDone) return 'finished';
  return c.done > 0 ? 'ongoing' : 'not-started';
}

/**
 * Courses in progress first, then not started (easiest level first), then
 * finished. Catalog order breaks ties.
 */
export function sortDashboardCourses(rows: LearnerCourse[]): LearnerCourse[] {
  return rows
    .map((row, i) => ({ row, i, stage: courseStage(row.lessons) }))
    .sort((a, b) =>
      STAGE_RANK[a.stage] - STAGE_RANK[b.stage]
      || (a.stage === 'not-started' ? LEVEL_RANK[a.row.course.level] - LEVEL_RANK[b.row.course.level] : 0)
      || a.i - b.i)
    .map((x) => x.row);
}

/**
 * The not-started course to suggest next: the easiest level not started yet
 * (Junior for a new learner, then Fintech, then E-commerce). Null when every
 * course is started or finished.
 */
export function suggestedCourseId(rows: LearnerCourse[]): string | null {
  const candidates = rows.filter((r) => courseStage(r.lessons) === 'not-started');
  if (candidates.length === 0) return null;
  return candidates.reduce((best, r) => (LEVEL_RANK[r.course.level] < LEVEL_RANK[best.course.level] ? r : best)).course.id;
}

/** "3 materi · 1 misi" for a set of lessons. */
export function lessonMix(lessons: LearnerCourse['lessons']): string {
  const articles = lessons.filter((l) => l.kind === 'article').length;
  const missions = lessons.filter((l) => l.kind === 'mission').length;
  return [articles && `${articles} materi`, missions && `${missions} misi`].filter(Boolean).join(' · ');
}

/** The simulator project a course's missions run on (its portfolio lives there). */
export function courseProjectId(row: LearnerCourse): string | null {
  for (const m of row.course.modules) for (const i of m.items) if (i.kind === 'mission') return i.projectId;
  return null;
}

/**
 * The latest feedback checkpoint the learner reached but never answered
 * (skipped with "Nanti saja", or closed), with a link that reopens it: the
 * last article before it, with ?feedback=<id> (CourseLessonMode opens it).
 */
export function pendingFeedback(row: LearnerCourse): { checkpointId: string; href: string } | null {
  const checkpoints = buildCheckpoints(row.course, row.lessons, row.feedback ?? {});
  const pending = checkpoints.filter((c) => c.flow && c.reached && !c.state).at(-1);
  if (!pending) return null;
  const article = row.lessons.slice(0, pending.lessonsBefore).filter((l) => l.kind === 'article' && l.available).at(-1);
  if (!article) return null;
  return { checkpointId: pending.item.id, href: `${article.href}&feedback=${encodeURIComponent(pending.item.id)}` };
}

/**
 * Note for a locked module that already has finished lessons: "1 misi sudah
 * selesai di Simulator" (missions are often done in the Simulator first),
 * "2 materi sudah dibaca", or both joined.
 */
export function doneAheadNote(lessons: LearnerCourse['lessons']): string {
  const missions = lessons.filter((l) => l.done && l.kind === 'mission').length;
  const articles = lessons.filter((l) => l.done && l.kind === 'article').length;
  return [missions && `${missions} misi sudah selesai di Simulator`, articles && `${articles} materi sudah dibaca`].filter(Boolean).join(' · ');
}

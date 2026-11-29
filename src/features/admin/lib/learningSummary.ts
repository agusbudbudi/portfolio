import type { LearnerCourse } from '../../qa-course/lib/heroCourse';
import { courseCompletion, nextLesson } from '../../qa-course/lib/courseOutline';
import type { ProjectProgress, SimulatorProject } from '../../../types/qaSimulator';
import { isPhaseComplete, isPortfolioReady, phaseState, projectCompletion } from '../../qa-simulator/lib/progress';

// Pure rules behind the member dashboard home cards: what counts as started,
// ongoing ("Lanjutkan belajar") and finished ("Hasil belajarmu").

export interface SimRow {
  project: SimulatorProject;
  progress: ProjectProgress;
  shareId: string | null;
}

export type LearningProgram = 'course' | 'simulator';

export const isCourseStarted = (lessons: LearnerCourse['lessons']) => courseCompletion(lessons).done > 0;

export const isSimulatorStarted = (project: SimulatorProject, progress: ProjectProgress) =>
  projectCompletion(project, progress).done > 0 || Object.keys(progress.assignments).length > 0;

/** Programs the learner has any progress in (finished counts too). */
export function startedPrograms(courseRows: LearnerCourse[], simRows: SimRow[]): Set<LearningProgram> {
  const started = new Set<LearningProgram>();
  if (courseRows.some(({ lessons }) => isCourseStarted(lessons))) started.add('course');
  if (simRows.some(({ project, progress }) => isSimulatorStarted(project, progress))) started.add('simulator');
  return started;
}

export interface OngoingItem {
  key: string;
  kind: LearningProgram;
  /** Course thumbnail URL, or the simulator project id (phone mockup). */
  thumb?: string;
  title: string;
  next: string;
  percent: number;
  href: string;
}

/**
 * Started-but-unfinished courses, then simulator projects. A simulator project
 * that an ongoing course uses as a mission is left out: continuing the course
 * already leads there, and listing it twice reads as two separate things.
 */
export function ongoingItems(courseRows: LearnerCourse[], simRows: SimRow[]): OngoingItem[] {
  const items: OngoingItem[] = [];
  const coveredProjects = new Set<string>();
  for (const { course, lessons } of courseRows) {
    const completion = courseCompletion(lessons);
    if (completion.done === 0 || completion.allDone) continue;
    for (const m of course.modules) for (const i of m.items) if (i.kind === 'mission') coveredProjects.add(i.projectId);
    const target = nextLesson(lessons);
    items.push({
      key: `course-${course.id}`,
      kind: 'course',
      thumb: course.thumbnailUrl,
      title: course.title,
      next: target ? target.title : '',
      percent: completion.percent,
      href: target?.href ?? `/courses/${course.slug}`,
    });
  }
  for (const { project, progress } of simRows) {
    if (coveredProjects.has(project.id)) continue;
    const completion = projectCompletion(project, progress);
    if (!isSimulatorStarted(project, progress) || completion.percent === 100) continue;
    const phaseIndex = project.phases.findIndex((_, i) => phaseState(project, i, progress, true) === 'available');
    const phase = phaseIndex >= 0 ? project.phases[phaseIndex] : undefined;
    items.push({
      key: `sim-${project.id}`,
      kind: 'simulator',
      thumb: project.id,
      title: project.title,
      next: phase ? `Phase ${phaseIndex + 1}: ${phase.shortTitle}` : '',
      percent: completion.percent,
      href: phase ? `/qa-simulator/${project.id}?phase=${encodeURIComponent(phase.id)}` : `/qa-simulator/${project.id}`,
    });
  }
  return items;
}

export interface ResultItem {
  key: string;
  kind: LearningProgram;
  /** Course slug or simulator project id. */
  id: string;
  title: string;
  href: string;
  /** Simulator public share token; null = private (or a course). */
  shareId: string | null;
}

/** Graduated courses, then simulator projects whose portfolio is ready. */
export function resultItems(courseRows: LearnerCourse[], simRows: SimRow[]): ResultItem[] {
  const items: ResultItem[] = [];
  for (const { course, lessons } of courseRows) {
    if (!courseCompletion(lessons).allDone) continue;
    items.push({ key: `course-${course.id}`, kind: 'course', id: course.slug, title: course.title, href: `/courses/${course.slug}/selesai`, shareId: null });
  }
  for (const { project, progress, shareId } of simRows) {
    if (!isPortfolioReady(project, progress)) continue;
    items.push({ key: `sim-${project.id}`, kind: 'simulator', id: project.id, title: project.title, href: `/qa-simulator/${project.id}/portfolio`, shareId });
  }
  return items;
}

export type FirstStepId = 'lesson' | 'phase' | 'portfolio' | 'booking';

export interface FirstStep {
  id: FirstStepId;
  done: boolean;
}

/**
 * "Langkah awal kamu" checklist on the dashboard home, in the order a new
 * learner should go: learn, practise, show it, get feedback. Booking counts
 * any booking ever made (a canceled one still means they found the flow).
 */
export function firstSteps(input: { courseRows: LearnerCourse[]; simRows: SimRow[]; hasPortfolio: boolean; hasBooking: boolean }): FirstStep[] {
  return [
    { id: 'lesson', done: input.courseRows.some(({ lessons }) => isCourseStarted(lessons)) },
    { id: 'phase', done: input.simRows.some(({ project, progress }) => project.phases.some((p) => isPhaseComplete(p, progress))) },
    { id: 'portfolio', done: input.hasPortfolio },
    { id: 'booking', done: input.hasBooking },
  ];
}

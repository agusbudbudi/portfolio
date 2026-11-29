import type { QaCourseDetail } from '../../../types/qaCourse';
import type { ProjectProgress, SimulatorProject } from '../../../types/qaSimulator';
import { sharedSimulatorProgress, sharedSimulatorProject } from '../../qa-simulator/lib/sharedSimulatorFetch';
import { fetchCourse, fetchCourseProgress, fetchCourses } from '../lib/courseApi';
import { buildLessons } from '../lib/courseOutline';
import type { LearnerCourse } from '../lib/heroCourse';
import { learnerCoursesCache } from '../../../lib/learnerDataCache';

async function loadLearnerCourses(token: string | null): Promise<LearnerCourse[]> {
  const summaries = await fetchCourses();
  // Details, the learner's course progress and simulator progress only need the
  // slugs, so they load side by side instead of one after another.
  const [detailsRaw, progresses, simRecords] = await Promise.all([
    Promise.all(summaries.map((c) => fetchCourse(c.slug))),
    Promise.all(summaries.map((c) => (token ? fetchCourseProgress(c.slug, token).catch(() => null) : Promise.resolve(null)))),
    token ? sharedSimulatorProgress(token).catch(() => []) : Promise.resolve([]),
  ]);
  const details = detailsRaw.filter((c): c is QaCourseDetail => Boolean(c));
  const progressBySlug = new Map(summaries.map((c, i) => [c.slug, progresses[i]]));

  // Simulator projects used by missions (shared with the QA Simulator loader).
  const projectIds = [...new Set(details.flatMap((c) => c.modules.flatMap((m) => m.items)).flatMap((i) => (i.kind === 'mission' ? [i.projectId] : [])))];
  const projects = await Promise.all(projectIds.map((id) => sharedSimulatorProject(id).catch(() => null)));

  const projectMap: Record<string, SimulatorProject> = Object.fromEntries(
    projects.filter((p): p is SimulatorProject => Boolean(p)).map((p) => [p.id, p])
  );
  const simMap: Record<string, ProjectProgress> = Object.fromEntries(simRecords.map((r) => [r.projectId, r.data]));
  return details.map((course) => ({
    course,
    feedback: progressBySlug.get(course.slug)?.feedback ?? {},
    lessons: buildLessons({
      course,
      projects: projectMap,
      simulatorProgress: simMap,
      completedArticleIds: new Set(progressBySlug.get(course.slug)?.completedArticleIds ?? []),
      loggedIn: Boolean(token),
    }),
  }));
}

/**
 * Every published course with the learner's lessons (article + mission
 * status) resolved. Shared by the dashboard (home + QA Course tab) and the
 * /courses hero card through learnerCoursesCache, so switching between them
 * doesn't refetch. Without a token the lessons are built as a guest's.
 * `rows` is null while loading.
 */
export function useLearnerCourses(token: string | null) {
  const entry = learnerCoursesCache.useEntry(token ?? 'guest', () => loadLearnerCourses(token), 'Gagal memuat QA Course.');
  return { rows: entry.value ?? null, error: entry.value ? null : entry.error ?? null };
}

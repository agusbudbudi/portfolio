import { courseCompletion } from './courseOutline';
import type { LearnerCourse } from './heroCourse';

export type CardProgress =
  | { kind: 'in-progress'; percent: number; done: number; total: number }
  | { kind: 'finished'; total: number };

/**
 * Progress chip per course slug for the /courses cards: only courses the
 * learner has started (a lesson done). Same completion rule as the hero card
 * (courseCompletion over available lessons).
 */
export function cardProgressBySlug(rows: LearnerCourse[]): Map<string, CardProgress> {
  const out = new Map<string, CardProgress>();
  for (const { course, lessons } of rows) {
    const c = courseCompletion(lessons);
    if (c.done === 0) continue;
    out.set(course.slug, c.allDone ? { kind: 'finished', total: c.total } : { kind: 'in-progress', percent: c.percent, done: c.done, total: c.total });
  }
  return out;
}

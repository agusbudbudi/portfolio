import type { QaCourseLevel } from '../../../types/qaCourse';

const LEVEL_RANK: Record<QaCourseLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export interface CoursePathStep<T> {
  course: T;
  /** 1-based position on the learning path. */
  step: number;
  /** Title of the course right before this one; null for the first. */
  after: string | null;
}

/**
 * The published courses as one learning path for the /courses list: ordered
 * by level (beginner → advanced), catalog order (created_at) within a level,
 * each step pointing at the one before it.
 */
export function coursePath<T extends { level: QaCourseLevel; title: string }>(courses: T[]): CoursePathStep<T>[] {
  const ordered = courses
    .map((course, i) => ({ course, i }))
    .sort((a, b) => LEVEL_RANK[a.course.level] - LEVEL_RANK[b.course.level] || a.i - b.i)
    .map(({ course }) => course);
  return ordered.map((course, i) => ({ course, step: i + 1, after: i > 0 ? ordered[i - 1].title : null }));
}

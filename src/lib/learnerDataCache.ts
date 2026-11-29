import { createSwrCache } from './swrCache';
import type { LearnerCourse } from '../features/qa-course/lib/heroCourse';
import type { LearnerSimulatorRow } from '../features/qa-simulator/hooks/useLearnerSimulator';

// Shared cache for the learner's QA Course and QA Simulator data (dashboard
// home, both dashboard tabs, /courses hero). Any write to that progress calls
// invalidateLearnerData() so the next screen refetches instead of showing it
// stale; otherwise data is reused for TTL.
const TTL_MS = 5 * 60 * 1000;

export const learnerCoursesCache = createSwrCache<LearnerCourse[]>(TTL_MS);
export const learnerSimulatorCache = createSwrCache<{ rows: LearnerSimulatorRow[]; comingSoon: string[] }>(TTL_MS);

export function invalidateLearnerData() {
  learnerCoursesCache.invalidate();
  learnerSimulatorCache.invalidate();
}

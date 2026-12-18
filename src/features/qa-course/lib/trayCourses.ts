import type { QaCourseSummary } from '../../../types/qaCourse';
import { fetchCourses } from './courseApi';

// Course list for the header "QA Course" tray, stale-while-revalidate: the last
// list is kept in localStorage (instant on a returning visit), the fetch runs
// once per page load and is shared by every caller (prefetch on hover/idle,
// the tray itself). See CoursesTrayPanel.

const STORAGE_KEY = 'mqa.courseTray.v1';

let memory: QaCourseSummary[] | null = null;
let inflight: Promise<QaCourseSummary[]> | null = null;
const listeners = new Set<(c: QaCourseSummary[]) => void>();

/** Last known list (memory, then localStorage), or null. */
export function cachedTrayCourses(): QaCourseSummary[] | null {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as QaCourseSummary[]) : null;
  } catch {
    return null;
  }
}

/** Fetch the course list once per page load (shared by every caller). */
export function prefetchTrayCourses(): Promise<QaCourseSummary[]> {
  if (!inflight) {
    inflight = fetchCourses().then((courses) => {
      memory = courses;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(courses)); } catch { /* private mode */ }
      listeners.forEach((l) => l(courses));
      return courses;
    });
    inflight.catch(() => { inflight = null; }); // allow a retry
  }
  return inflight;
}

/** Called with every fresh list; returns an unsubscribe. */
export function onTrayCourses(listener: (c: QaCourseSummary[]) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

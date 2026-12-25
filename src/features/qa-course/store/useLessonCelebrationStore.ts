import { create } from 'zustand';

export interface LessonCelebration {
  /** 'module' when this lesson finished its module. */
  kind: 'lesson' | 'module';
  lessonTitle: string;
  moduleIndex: number;
  moduleTitle: string;
  /** Lessons done in the course after this one, and the total. */
  done: number;
  total: number;
}

interface LessonCelebrationState {
  current: (LessonCelebration & { id: number }) | null;
  show: (c: LessonCelebration) => void;
  clear: () => void;
}

/**
 * "Lesson selesai" toast, set right before navigating to the next lesson so
 * it shows on the next page (article lesson or simulator mission); read by
 * LessonDoneToast, mounted in the course and simulator layouts.
 */
export const useLessonCelebrationStore = create<LessonCelebrationState>((set) => ({
  current: null,
  show: (c) => set({ current: { ...c, id: Date.now() } }),
  clear: () => set({ current: null }),
}));

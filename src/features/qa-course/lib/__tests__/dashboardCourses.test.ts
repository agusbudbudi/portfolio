import { describe, expect, it } from 'vitest';
import { buildLessons } from '../courseOutline';
import { courseProjectId, doneAheadNote, lessonMix, pendingFeedback, sortDashboardCourses, suggestedCourseId } from '../dashboardCourses';
import type { QaCourseLevel } from '../../../../types/qaCourse';
import { course, progress, project } from './fixtures';

const row = (id: string, level: QaCourseLevel, done: string[] = [], submitted: string[] = []) => {
  const c = course({ id, slug: id, level });
  return {
    course: c,
    lessons: buildLessons({
      course: c,
      projects: { splitbill: project },
      simulatorProgress: { splitbill: progress(...submitted) },
      completedArticleIds: new Set(done),
      loggedIn: true,
    }),
  };
};
const ALL = { done: ['art1', 'art2', 'art3'], submitted: ['a1', 'a2', 'a3'] };

describe('sortDashboardCourses', () => {
  it('puts ongoing first, then not started by level, then finished', () => {
    const rows = [
      row('done', 'beginner', ALL.done, ALL.submitted),
      row('adv', 'advanced'),
      row('mid', 'intermediate'),
      row('going', 'advanced', ['art1']),
    ];
    expect(sortDashboardCourses(rows).map((r) => r.course.id)).toEqual(['going', 'mid', 'adv', 'done']);
  });
});

describe('suggestedCourseId', () => {
  it('suggests the easiest course not started yet', () => {
    expect(suggestedCourseId([row('mid', 'intermediate'), row('beg', 'beginner')])).toBe('beg');
    expect(suggestedCourseId([row('beg', 'beginner', ALL.done, ALL.submitted), row('adv', 'advanced'), row('mid', 'intermediate')])).toBe('mid');
  });

  it('is null when everything is started', () => {
    expect(suggestedCourseId([row('beg', 'beginner', ['art1'])])).toBeNull();
  });
});

describe('lessonMix / courseProjectId', () => {
  it('counts articles and missions', () => {
    const { lessons } = row('c', 'beginner');
    expect(lessonMix(lessons.filter((l) => l.moduleIndex === 0))).toBe('2 materi · 1 misi');
  });

  it('finds the simulator project behind the missions', () => {
    expect(courseProjectId(row('c', 'beginner'))).toBe('splitbill');
  });
});

describe('pendingFeedback', () => {
  // Checkpoint "cp" at the end of module 1 (after art1, art2, mission p1).
  const withCheckpoint = (done: string[], submitted: string[], feedback = {}) => {
    const r = row('c', 'beginner', done, submitted);
    r.course.feedbackFlows = { f1: { id: 'f1', title: 'Feedback', questions: [] } };
    r.course.modules[0].items.push({ id: 'cp', kind: 'feedback', flowId: 'f1' });
    return { ...r, feedback };
  };

  it('is nothing until the checkpoint is reached', () => {
    expect(pendingFeedback(withCheckpoint(['art1'], []))).toBeNull();
  });

  it('links a reached, unanswered checkpoint to the last article before it', () => {
    expect(pendingFeedback(withCheckpoint(['art1', 'art2'], ['a1', 'a2']))).toEqual({
      checkpointId: 'cp',
      href: '/qa-library/art2-slug?course=c&feedback=cp',
    });
  });

  it('is nothing once answered', () => {
    const answered = { cp: { status: 'submitted' as const, answers: {}, updatedAt: '' } };
    expect(pendingFeedback(withCheckpoint(['art1', 'art2'], ['a1', 'a2'], answered))).toBeNull();
  });
});

describe('doneAheadNote', () => {
  it('names the mission finished in the Simulator ahead of the course order', () => {
    // Module 2 (art3, mission p2) is locked, but p2 was done in the Simulator.
    const { lessons } = row('c', 'beginner', [], ['a3']);
    const mod2 = lessons.filter((l) => l.moduleIndex === 1);
    expect(mod2.every((l) => l.lock !== null)).toBe(true);
    expect(doneAheadNote(mod2)).toBe('1 misi sudah selesai di Simulator');
  });
});

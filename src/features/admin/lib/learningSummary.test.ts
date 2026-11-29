import { describe, expect, it } from 'vitest';
import { buildLessons } from '../../qa-course/lib/courseOutline';
import { course, progress, project } from '../../qa-course/lib/__tests__/fixtures';
import type { SimulatorProject } from '../../../types/qaSimulator';
import { firstSteps, ongoingItems, resultItems, startedPrograms, type SimRow } from './learningSummary';

// Course "junior": art1, art2, mission p1 (a1, a2) · art3, mission p2 (a3), on project "splitbill".
const courseRow = (done: string[], submitted: string[] = []) => {
  const c = course();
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

const sim = (submitted: string[], opts: { shareId?: string | null; p?: SimulatorProject } = {}): SimRow => ({
  project: opts.p ?? project,
  progress: progress(...submitted),
  shareId: opts.shareId ?? null,
});

// A second project no course uses.
const other = { ...project, id: 'ewallet' } as SimulatorProject;

describe('startedPrograms', () => {
  it('is empty for a new learner', () => {
    expect([...startedPrograms([courseRow([])], [sim([])])]).toEqual([]);
  });

  it('marks each program once anything in it is done', () => {
    expect([...startedPrograms([courseRow(['art1'])], [sim([])])]).toEqual(['course']);
    expect([...startedPrograms([courseRow([])], [sim(['a1'], { p: other })])]).toEqual(['simulator']);
  });

  it('counts a finished program as started', () => {
    expect(startedPrograms([courseRow(['art1', 'art2', 'art3'], ['a1', 'a2', 'a3'])], []).has('course')).toBe(true);
  });
});

describe('ongoingItems', () => {
  it('lists a started course, pointing at its next lesson', () => {
    const [item] = ongoingItems([courseRow(['art1'])], []);
    expect(item).toMatchObject({ kind: 'course', title: 'Junior', next: 'Artikel art2', percent: 20 });
    expect(item.href).toContain('art2-slug');
  });

  it('leaves out courses not started or finished', () => {
    expect(ongoingItems([courseRow([])], [])).toEqual([]);
    expect(ongoingItems([courseRow(['art1', 'art2', 'art3'], ['a1', 'a2', 'a3'])], [])).toEqual([]);
  });

  it('lists a started simulator project at its next open phase', () => {
    const [item] = ongoingItems([], [sim(['a1', 'a2'], { p: other })]);
    expect(item.kind).toBe('simulator');
    expect(item.next).toMatch(/^Phase 2: /);
    expect(item.href).toBe('/qa-simulator/ewallet?phase=p2');
  });

  it('hides a simulator project an ongoing course already uses', () => {
    const items = ongoingItems([courseRow(['art1', 'art2'], ['a1'])], [sim(['a1']), sim(['a1'], { p: other })]);
    expect(items.map((i) => i.key)).toEqual(['course-c1', 'sim-ewallet']);
  });

  it('still lists that project once the course is finished elsewhere', () => {
    const items = ongoingItems([courseRow([])], [sim(['a1'])]);
    expect(items.map((i) => i.key)).toEqual(['sim-splitbill']);
  });
});

describe('resultItems', () => {
  it('lists a graduated course with its graduation page', () => {
    const [item] = resultItems([courseRow(['art1', 'art2', 'art3'], ['a1', 'a2', 'a3'])], []);
    expect(item).toMatchObject({ kind: 'course', href: '/courses/junior/selesai', shareId: null });
  });

  it('lists a simulator project once its portfolio is ready, with its share token', () => {
    expect(resultItems([], [sim(['a1'])])).toEqual([]);
    const [item] = resultItems([], [sim(['a1', 'a2', 'a3'], { shareId: 'tok' })]);
    expect(item).toMatchObject({ kind: 'simulator', href: '/qa-simulator/splitbill/portfolio', shareId: 'tok' });
  });
});

describe('firstSteps', () => {
  const done = (steps: ReturnType<typeof firstSteps>) => steps.filter((s) => s.done).map((s) => s.id);

  it('starts with nothing done, in learn → practise → show → feedback order', () => {
    const steps = firstSteps({ courseRows: [courseRow([])], simRows: [sim([])], hasPortfolio: false, hasBooking: false });
    expect(steps.map((s) => s.id)).toEqual(['lesson', 'phase', 'portfolio', 'booking']);
    expect(done(steps)).toEqual([]);
  });

  it('needs a whole simulator phase, not just one assignment', () => {
    expect(done(firstSteps({ courseRows: [], simRows: [sim(['a1'])], hasPortfolio: false, hasBooking: false }))).toEqual([]);
    expect(done(firstSteps({ courseRows: [], simRows: [sim(['a1', 'a2'])], hasPortfolio: false, hasBooking: false }))).toEqual(['phase']);
  });

  it('ticks each step from its own signal', () => {
    const steps = firstSteps({ courseRows: [courseRow(['art1'])], simRows: [], hasPortfolio: true, hasBooking: true });
    expect(done(steps)).toEqual(['lesson', 'portfolio', 'booking']);
  });
});

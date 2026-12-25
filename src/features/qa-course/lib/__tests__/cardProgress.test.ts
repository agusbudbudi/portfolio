import { describe, expect, it } from 'vitest';
import { buildLessons } from '../courseOutline';
import { cardProgressBySlug } from '../cardProgress';
import type { LearnerCourse } from '../heroCourse';
import { course, progress, project } from './fixtures';

// Lessons: art1, art2, mission p1 (a1+a2), art3, mission p2 (a3) = 5.
function row(slug: string, articles: string[], submitted: string[] = []): LearnerCourse {
  const c = course({ id: slug, slug, title: slug });
  return {
    course: c,
    lessons: buildLessons({
      course: c,
      projects: { [project.id]: project },
      simulatorProgress: { [project.id]: progress(...submitted) },
      completedArticleIds: new Set(articles),
      loggedIn: true,
    }),
  };
}

describe('cardProgressBySlug', () => {
  it('leaves out courses with no lesson done', () => {
    expect(cardProgressBySlug([row('a', [])]).size).toBe(0);
  });

  it('gives the percent of a course in progress', () => {
    expect(cardProgressBySlug([row('a', ['art1', 'art2'])]).get('a')).toEqual({ kind: 'in-progress', percent: 40, done: 2, total: 5 });
  });

  it('marks a finished course', () => {
    const map = cardProgressBySlug([row('a', ['art1', 'art2', 'art3'], ['a1', 'a2', 'a3']), row('b', ['art1'])]);
    expect(map.get('a')).toEqual({ kind: 'finished', total: 5 });
    expect(map.get('b')?.kind).toBe('in-progress');
  });
});

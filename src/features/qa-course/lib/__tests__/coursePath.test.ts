import { describe, expect, it } from 'vitest';
import { coursePath } from '../coursePath';

const c = (title: string, level: 'beginner' | 'intermediate' | 'advanced') => ({ title, level });

describe('coursePath', () => {
  it('orders by level and links each step to the previous course', () => {
    const path = coursePath([c('E-commerce', 'advanced'), c('Junior', 'beginner'), c('Fintech', 'intermediate')]);
    expect(path.map((p) => [p.step, p.course.title, p.after])).toEqual([
      [1, 'Junior', null],
      [2, 'Fintech', 'Junior'],
      [3, 'E-commerce', 'Fintech'],
    ]);
  });

  it('keeps catalog order within the same level', () => {
    const path = coursePath([c('B', 'intermediate'), c('A', 'beginner'), c('C', 'intermediate')]);
    expect(path.map((p) => p.course.title)).toEqual(['A', 'B', 'C']);
  });

  it('returns an empty path for no courses', () => {
    expect(coursePath([])).toEqual([]);
  });
});

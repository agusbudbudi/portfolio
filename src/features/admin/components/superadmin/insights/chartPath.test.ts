import { describe, expect, it } from 'vitest';
import { niceAxis, smoothPath } from './chartPath';

/** Every number in the path, in order. */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('smoothPath', () => {
  it('handles empty and short series with straight segments', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([[0, 10], [10, 20]])).toBe('M 0 10 L 10 20');
  });

  it('draws one curve per gap, through every point', () => {
    const d = smoothPath([[0, 50], [10, 20], [20, 40], [30, 40]]);
    expect(d.startsWith('M 0 50')).toBe(true);
    expect(d.match(/C /g)).toHaveLength(3);
    expect(d.endsWith('30 40')).toBe(true);
  });

  it('never overshoots the data (stays between the lowest and highest y)', () => {
    const points = [[0, 100], [10, 100], [20, 10], [30, 100], [40, 100], [50, 60]] as const;
    const ys = numbers(smoothPath(points)).filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  });

  it('keeps flat runs flat', () => {
    const d = smoothPath([[0, 80], [10, 80], [20, 80]]);
    expect(numbers(d).filter((_, i) => i % 2 === 1).every((y) => y === 80)).toBe(true);
  });
});

describe('niceAxis', () => {
  it('uses round steps', () => {
    expect(niceAxis(0)).toEqual({ max: 1, ticks: [0, 1] });
    expect(niceAxis(4)).toEqual({ max: 4, ticks: [0, 1, 2, 3, 4] });
    expect(niceAxis(5)).toEqual({ max: 6, ticks: [0, 2, 4, 6] });
    expect(niceAxis(17)).toEqual({ max: 20, ticks: [0, 5, 10, 15, 20] });
    expect(niceAxis(130)).toEqual({ max: 150, ticks: [0, 50, 100, 150] });
  });
});

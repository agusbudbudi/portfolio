import { describe, expect, it } from 'vitest';
import { HIDE_AFTER_PX, nextScrollState } from './useHideOnScroll';

describe('nextScrollState', () => {
  const start = { lastY: 0, hidden: false };

  it('never hides near the top', () => {
    expect(nextScrollState(start, HIDE_AFTER_PX).hidden).toBe(false);
    expect(nextScrollState({ lastY: 500, hidden: true }, 20).hidden).toBe(false);
  });

  it('hides when scrolling down past the threshold', () => {
    expect(nextScrollState({ lastY: 100, hidden: false }, 200).hidden).toBe(true);
  });

  it('shows again when scrolling up', () => {
    expect(nextScrollState({ lastY: 600, hidden: true }, 560).hidden).toBe(false);
  });

  it('ignores tiny moves', () => {
    const prev = { lastY: 300, hidden: true };
    expect(nextScrollState(prev, 297)).toBe(prev);
    expect(nextScrollState(prev, 304)).toBe(prev);
  });
});

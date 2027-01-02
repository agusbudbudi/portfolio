import { describe, expect, it } from 'vitest';
import { dragOffset, swipeStep } from './useSwipeSlider';

describe('swipeStep', () => {
  it('steps to the next slide on a left swipe', () => {
    expect(swipeStep(-80, 5, 360)).toBe(1);
  });
  it('steps back on a right swipe', () => {
    expect(swipeStep(80, 5, 360)).toBe(-1);
  });
  it('stays on a short swipe', () => {
    expect(swipeStep(-30, 0, 200)).toBe(0);
  });
  it('needs 15% of a wide viewport', () => {
    expect(swipeStep(-100, 0, 1000)).toBe(0);
    expect(swipeStep(-160, 0, 1000)).toBe(1);
  });
  it('stays when the gesture is mostly vertical', () => {
    expect(swipeStep(-60, 90, 360)).toBe(0);
  });
});

describe('dragOffset', () => {
  it('follows the finger in the middle', () => {
    expect(dragOffset(-60, false, false)).toBe(-60);
  });
  it('resists past the first and last slide', () => {
    expect(dragOffset(60, true, false)).toBe(20);
    expect(dragOffset(-60, false, true)).toBe(-20);
    expect(dragOffset(-60, true, false)).toBe(-60);
  });
});

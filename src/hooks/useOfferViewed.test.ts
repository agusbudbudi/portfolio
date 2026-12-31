import { describe, expect, it } from 'vitest';
import { isHalfVisible } from './useOfferViewed';

describe('isHalfVisible', () => {
  it('counts half of the offer on screen', () => {
    expect(isHalfVisible(0.5, 200, 800)).toBe(true);
    expect(isHalfVisible(0.49, 196, 800)).toBe(false);
  });

  it('counts an offer taller than the screen once it fills half the screen', () => {
    expect(isHalfVisible(0.3, 420, 800)).toBe(true);
    expect(isHalfVisible(0.3, 300, 800)).toBe(false);
  });

  it('ignores a zero viewport', () => {
    expect(isHalfVisible(0.1, 50, 0)).toBe(false);
  });
});

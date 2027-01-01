import { describe, expect, it } from 'vitest';
import { stickyTop } from './useStickyTop';

describe('stickyTop', () => {
  it('uses the preferred offset when the element fits', () => {
    expect(stickyTop(900, 650, 96, 16)).toBe(96);
  });

  it('goes negative when taller than the viewport, so its bottom stays in view', () => {
    expect(stickyTop(700, 720, 96, 16)).toBe(-36);
  });

  it('sits between 0 and the preferred offset when it almost fits', () => {
    expect(stickyTop(800, 720, 96, 16)).toBe(64);
  });
});

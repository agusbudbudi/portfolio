import { describe, expect, it } from 'vitest';
import { courseHeroImage, DEFAULT_COURSE_HERO } from './courseHeroImages';

describe('courseHeroImage', () => {
  it('falls back to the default photo for a course without its own', () => {
    expect(courseHeroImage('no-such-course')).toBe(DEFAULT_COURSE_HERO);
  });

  it('gives each live course its own photo', () => {
    const srcs = ['junior-qa-ready', 'fintech-qa-ready', 'ecommerce-qa-ready'].map((s) => courseHeroImage(s).src);
    expect(new Set(srcs).size).toBe(3);
    expect(srcs).not.toContain(DEFAULT_COURSE_HERO.src);
  });

  it('gives every image alt text and a size', () => {
    for (const slug of ['junior-qa-ready', 'fintech-qa-ready', 'ecommerce-qa-ready']) {
      const img = courseHeroImage(slug);
      expect(img.alt.length).toBeGreaterThan(10);
      expect(img.width).toBeGreaterThan(0);
      expect(img.height).toBeGreaterThan(0);
    }
  });
});

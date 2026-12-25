import { describe, expect, it } from 'vitest';
import { closestSlug, editDistance } from './closestSlug';

const courses = [{ slug: 'junior-qa-ready' }, { slug: 'fintech-qa-ready' }, { slug: 'ecommerce-qa-ready' }];

describe('editDistance', () => {
  it('counts single edits', () => {
    expect(editDistance('junio', 'junior')).toBe(1);
    expect(editDistance('abc', 'abc')).toBe(0);
    expect(editDistance('', 'abc')).toBe(3);
  });
});

describe('closestSlug', () => {
  it('finds a typo', () => {
    expect(closestSlug('junio-qa-ready', courses)?.slug).toBe('junior-qa-ready');
    expect(closestSlug('fintek-qa-redy', courses)?.slug).toBe('fintech-qa-ready');
  });
  it('finds a partial slug', () => {
    expect(closestSlug('ecommerce', courses)?.slug).toBe('ecommerce-qa-ready');
    expect(closestSlug('Fintech QA', courses)?.slug).toBe('fintech-qa-ready');
    expect(closestSlug('fintek', courses)?.slug).toBe('fintech-qa-ready');
    expect(closestSlug('junir', courses)?.slug).toBe('junior-qa-ready');
  });
  it('returns null when nothing is close', () => {
    expect(closestSlug('belajar-cypress-lanjutan', courses)).toBeNull();
    expect(closestSlug('', courses)).toBeNull();
    expect(closestSlug('qa', courses)).toBeNull();
  });
});

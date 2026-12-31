import { describe, expect, it } from 'vitest';
import { resolveDashboardView, viewForPath } from './useDashboardViewStore';

describe('resolveDashboardView', () => {
  it('keeps a pick the account may see, else falls back to the first allowed view', () => {
    expect(resolveDashboardView('mentor', ['user', 'mentor'])).toBe('mentor');
    expect(resolveDashboardView('mentor', ['user'])).toBe('user');
    expect(resolveDashboardView(null, ['admin', 'user', 'mentor'])).toBe('admin');
    expect(resolveDashboardView(null, ['user', 'mentor'])).toBe('user');
  });
});

describe('viewForPath', () => {
  it('sends mentor review links to the mentor view and learner pages to the user view', () => {
    expect(viewForPath('/dashboard/reviews/mentor/rv_1')).toBe('mentor');
    expect(viewForPath('/dashboard/reviews/rv_1')).toBe('user');
    expect(viewForPath('/dashboard/reviews/new')).toBe('user');
    expect(viewForPath('/dashboard/courses/junior-qa-ready')).toBe('user');
    expect(viewForPath('/dashboard/pesanan/ord_abc123def456gh')).toBe('user');
    expect(viewForPath('/dashboard/simulator')).toBe('user');
  });

  it('leaves paths that exist in several views alone', () => {
    expect(viewForPath('/dashboard')).toBeNull();
    expect(viewForPath('/dashboard/reviews')).toBeNull();
    expect(viewForPath('/dashboard/booking')).toBeNull();
    expect(viewForPath('/dashboard/mentor')).toBeNull();
  });
});

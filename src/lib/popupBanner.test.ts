import { describe, expect, it } from 'vitest';
import { popupAllowedOn, popupLink, popupState, validatePopupBanner } from './popupBanner';

const IMG = 'https://x.public.blob.vercel-storage.com/Banner/promo.webp';

describe('validatePopupBanner', () => {
  it('accepts an image with a path link', () => {
    const r = validatePopupBanner({ enabled: true, imageUrl: IMG, imageAlt: ' Promo ', linkUrl: '/courses' });
    expect(r).toEqual({ ok: true, popup: { enabled: true, imageUrl: IMG, imageAlt: 'Promo', linkUrl: '/courses' } });
  });
  it('needs an image to be shown', () => {
    const r = validatePopupBanner({ enabled: true });
    expect(r.ok).toBe(false);
  });
  it('allows saving a hidden draft without an image', () => {
    expect(validatePopupBanner({ enabled: false }).ok).toBe(true);
  });
  it('refuses unsafe links and non-https images', () => {
    const r = validatePopupBanner({ enabled: false, imageUrl: 'http://x/a.png', linkUrl: 'javascript:alert(1)' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveLength(2);
    expect(validatePopupBanner({ enabled: false, linkUrl: '//evil.com' }).ok).toBe(false);
  });
  it('refuses an end before the start', () => {
    const r = validatePopupBanner({ enabled: false, startsAt: '2027-02-01T00:00:00Z', endsAt: '2027-01-01T00:00:00Z' });
    expect(r.ok).toBe(false);
  });
  it('drops empty optional fields', () => {
    const r = validatePopupBanner({ enabled: false, imageAlt: '', linkUrl: '' });
    expect(r).toEqual({ ok: true, popup: { enabled: false } });
  });
});

describe('popupState', () => {
  const now = new Date('2027-01-10T00:00:00Z');
  it('is hidden when switched off, incomplete without an image', () => {
    expect(popupState({ enabled: false, imageUrl: IMG }, now)).toBe('hidden');
    expect(popupState({ enabled: true }, now)).toBe('incomplete');
  });
  it('follows the schedule', () => {
    expect(popupState({ enabled: true, imageUrl: IMG }, now)).toBe('live');
    expect(popupState({ enabled: true, imageUrl: IMG, startsAt: '2027-01-11T00:00:00Z' }, now)).toBe('scheduled');
    expect(popupState({ enabled: true, imageUrl: IMG, endsAt: '2027-01-10T00:00:00Z' }, now)).toBe('ended');
  });
});

describe('popupLink', () => {
  it('opens paths in the same tab and https in a new one', () => {
    expect(popupLink({ enabled: true, linkUrl: '/produk' })).toEqual({ url: '/produk', internal: true });
    expect(popupLink({ enabled: true, linkUrl: 'https://isqa.or.id' })).toEqual({ url: 'https://isqa.or.id', internal: false });
    expect(popupLink({ enabled: true })).toBeNull();
  });
});

describe('popupAllowedOn', () => {
  it('shows on public landing pages', () => {
    expect(popupAllowedOn('/')).toBe(true);
    expect(popupAllowedOn('/courses')).toBe(true);
    expect(popupAllowedOn('/produk/interview-kit')).toBe(true);
    expect(popupAllowedOn('/portfolio')).toBe(true);
  });
  it('stays off work areas, legal pages and personal portfolios', () => {
    expect(popupAllowedOn('/dashboard')).toBe(false);
    expect(popupAllowedOn('/dashboard/reviews')).toBe(false);
    expect(popupAllowedOn('/login')).toBe(false);
    expect(popupAllowedOn('/qa-simulator/sandbox/splitbill')).toBe(false);
    expect(popupAllowedOn('/c/ABC123')).toBe(false);
    expect(popupAllowedOn('/syarat-ketentuan/')).toBe(false);
    expect(popupAllowedOn('/portfolio/agus')).toBe(false);
    expect(popupAllowedOn('/personal-portfolio/about')).toBe(false);
  });
  it('does not match a longer word', () => {
    expect(popupAllowedOn('/dashboardx')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BANNER, bannerBackground, bannerCta, bannerState, isSafeBannerUrl, normalizeHex, resolveTextTone, validateAnnouncementBanner,
} from './announcementBanner';
import type { AnnouncementBanner } from '../types/announcementBanner';

const live: AnnouncementBanner = { ...DEFAULT_BANNER, enabled: true, title: 'Promo akhir tahun' };

describe('validateAnnouncementBanner', () => {
  it('accepts a full banner and trims text', () => {
    const r = validateAnnouncementBanner({ ...live, title: '  Promo  ', subtitle: ' Diskon 50% ', ctaLabel: 'Lihat', ctaUrl: '/courses', colorFrom: '#AABBCC' });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.banner.title).toBe('Promo');
      expect(r.banner.subtitle).toBe('Diskon 50%');
      expect(r.banner.colorFrom).toBe('#aabbcc');
    }
  });

  it('requires a title only when enabled', () => {
    expect(validateAnnouncementBanner({ ...DEFAULT_BANNER }).ok).toBe(true);
    expect(validateAnnouncementBanner({ ...DEFAULT_BANNER, enabled: true }).ok).toBe(false);
  });

  it('needs CTA label and url together, and a safe url', () => {
    expect(validateAnnouncementBanner({ ...live, ctaLabel: 'Lihat' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, ctaUrl: '/x' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, ctaLabel: 'Go', ctaUrl: 'javascript:alert(1)' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, ctaLabel: 'Go', ctaUrl: '//evil.com' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, ctaLabel: 'Go', ctaUrl: 'https://mentorqa.com/x' }).ok).toBe(true);
  });

  it('rejects bad colours, schedule order and non-https icons', () => {
    expect(validateAnnouncementBanner({ ...live, colorTo: 'red' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, iconUrl: 'http://x.com/a.png' }).ok).toBe(false);
    expect(validateAnnouncementBanner({ ...live, startsAt: '2026-12-02T00:00:00Z', endsAt: '2026-12-01T00:00:00Z' }).ok).toBe(false);
  });
});

describe('bannerState', () => {
  const now = new Date('2026-12-10T00:00:00Z');
  it('follows enabled, title and schedule', () => {
    expect(bannerState({ ...live, enabled: false }, now)).toBe('hidden');
    expect(bannerState({ ...live, title: ' ' }, now)).toBe('incomplete');
    expect(bannerState({ ...live, startsAt: '2026-12-11T00:00:00Z' }, now)).toBe('scheduled');
    expect(bannerState({ ...live, endsAt: '2026-12-10T00:00:00Z' }, now)).toBe('ended');
    expect(bannerState({ ...live, startsAt: '2026-12-01T00:00:00Z', endsAt: '2026-12-31T00:00:00Z' }, now)).toBe('live');
  });
});

describe('helpers', () => {
  it('normalizes hex input', () => {
    expect(normalizeHex('abc')).toBe('#aabbcc');
    expect(normalizeHex('#2590FF')).toBe('#2590ff');
    expect(normalizeHex('zzz')).toBeNull();
  });

  it('picks the readable text tone', () => {
    expect(resolveTextTone({ colorFrom: '#0f172a', colorTo: '#334155', textTone: 'auto' })).toBe('light');
    expect(resolveTextTone({ colorFrom: '#fde68a', colorTo: '#fef3c7', textTone: 'auto' })).toBe('dark');
    expect(resolveTextTone({ colorFrom: '#fde68a', colorTo: '#fef3c7', textTone: 'light' })).toBe('light');
  });

  it('renders solid colour when both ends match', () => {
    expect(bannerBackground({ colorFrom: '#111111', colorTo: '#111111', angle: 90 })).toBe('#111111');
    expect(bannerBackground({ colorFrom: '#111111', colorTo: '#222222', angle: 135 })).toBe('linear-gradient(135deg, #111111, #222222)');
  });

  it('cta and url safety', () => {
    expect(isSafeBannerUrl('/courses?x=1')).toBe(true);
    expect(isSafeBannerUrl('http://x.com')).toBe(false);
    expect(bannerCta({ ...live, ctaLabel: 'Go', ctaUrl: 'https://x.com' })).toEqual({ label: 'Go', url: 'https://x.com', internal: false });
    expect(bannerCta({ ...live, ctaLabel: 'Go' })).toBeNull();
  });
});

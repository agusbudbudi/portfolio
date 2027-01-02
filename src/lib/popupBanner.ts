// Rules for the first-visit popup banner, shared by the API (validation) and
// the app (rendering, admin preview). Runtime imports keep their `.js`
// extension: the API loads this file as Node ESM.
import type { PopupBanner } from '../types/popupBanner';
import { isInternalBannerUrl, isSafeBannerUrl } from './announcementBanner.js';

export const POPUP_LIMITS = { url: 500, alt: 160 } as const;

export const DEFAULT_POPUP: PopupBanner = { enabled: false };

// Pages where a promo popup doesn't belong: signed-in work areas, sign-in and
// onboarding, the simulator's fake apps, certificate verification, legal
// pages, and portfolios (they speak for their owner, not for Mentor.QA).
export const POPUP_HIDDEN_PREFIXES = [
  '/dashboard', '/login', '/onboarding', '/qa-simulator/sandbox/', '/c/', '/kebijakan-privasi', '/syarat-ketentuan',
  '/portfolio/', '/personal-portfolio', '/testimoni',
];

/** A prefix ending in `/` matches only pages under it (`/portfolio/x`, not the
 *  `/portfolio` landing); any other matches itself and its sub-pages. */
export function popupAllowedOn(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return !POPUP_HIDDEN_PREFIXES.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)));
}

export type PopupState = 'hidden' | 'scheduled' | 'live' | 'ended' | 'incomplete';

export function popupState(popup: PopupBanner, now: Date = new Date()): PopupState {
  if (!popup.enabled) return 'hidden';
  if (!popup.imageUrl) return 'incomplete';
  const t = now.getTime();
  if (popup.startsAt && t < Date.parse(popup.startsAt)) return 'scheduled';
  if (popup.endsAt && t >= Date.parse(popup.endsAt)) return 'ended';
  return 'live';
}

export function isPopupLive(popup: PopupBanner, now?: Date): boolean {
  return popupState(popup, now) === 'live';
}

/** Click target of the image, or null when there is none (or it isn't safe). */
export function popupLink(popup: PopupBanner): { url: string; internal: boolean } | null {
  const url = popup.linkUrl?.trim();
  if (!url || !isSafeBannerUrl(url)) return null;
  return { url, internal: isInternalBannerUrl(url) };
}

type Result = { ok: true; popup: PopupBanner } | { ok: false; errors: string[] };

function optionalText(value: unknown, max: number, name: string, errors: string[]): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    errors.push(`${name}: harus teks.`);
    return undefined;
  }
  const v = value.trim();
  if (v.length > max) errors.push(`${name}: maksimal ${max} karakter.`);
  return v || undefined;
}

function optionalDate(value: unknown, name: string, errors: string[]): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    errors.push(`${name}: tanggal tidak valid.`);
    return undefined;
  }
  return new Date(value).toISOString();
}

export function validatePopupBanner(input: unknown): Result {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['Data popup tidak valid.'] };
  const raw = input as Record<string, unknown>;
  const errors: string[] = [];

  const enabled = raw.enabled === true;
  const imageUrl = optionalText(raw.imageUrl, POPUP_LIMITS.url, 'Gambar', errors);
  if (imageUrl && !/^https:\/\//i.test(imageUrl)) errors.push('Gambar: harus link https.');
  if (enabled && !imageUrl) errors.push('Gambar wajib diunggah untuk menampilkan popup.');
  const imageAlt = optionalText(raw.imageAlt, POPUP_LIMITS.alt, 'Teks alternatif', errors);
  const linkUrl = optionalText(raw.linkUrl, POPUP_LIMITS.url, 'URL tujuan', errors);
  if (linkUrl && !isSafeBannerUrl(linkUrl)) errors.push('URL tujuan: pakai path seperti /courses atau link https://.');

  const startsAt = optionalDate(raw.startsAt, 'Mulai tayang', errors);
  const endsAt = optionalDate(raw.endsAt, 'Selesai tayang', errors);
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) errors.push('Selesai tayang harus setelah mulai tayang.');

  if (errors.length) return { ok: false, errors };
  const popup: PopupBanner = { enabled };
  if (imageUrl) popup.imageUrl = imageUrl;
  if (imageAlt) popup.imageAlt = imageAlt;
  if (linkUrl) popup.linkUrl = linkUrl;
  if (startsAt) popup.startsAt = startsAt;
  if (endsAt) popup.endsAt = endsAt;
  return { ok: true, popup };
}

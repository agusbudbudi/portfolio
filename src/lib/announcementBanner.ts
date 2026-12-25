// Rules for the site-wide top banner, shared by the API (validation) and the
// app (rendering, admin preview). No runtime imports: the API loads this file
// as Node ESM.
import type { AnnouncementBanner, BannerTextTone } from '../types/announcementBanner';

export const BANNER_LIMITS = { title: 90, subtitle: 160, ctaLabel: 30, url: 500 } as const;

export const DEFAULT_BANNER: AnnouncementBanner = {
  enabled: false,
  title: '',
  colorFrom: '#2590ff',
  colorTo: '#7c3aed',
  angle: 90,
  textTone: 'auto',
};

/** Ready-made colour pairs for the admin picker. */
export const BANNER_PRESETS: { id: string; label: string; from: string; to: string }[] = [
  { id: 'brand', label: 'Mentor.QA', from: '#2590ff', to: '#7c3aed' },
  { id: 'ocean', label: 'Ocean', from: '#0ea5e9', to: '#2563eb' },
  { id: 'sunset', label: 'Sunset', from: '#f97316', to: '#db2777' },
  { id: 'mint', label: 'Mint', from: '#10b981', to: '#0d9488' },
  { id: 'honey', label: 'Honey', from: '#fde68a', to: '#fb923c' },
  { id: 'night', label: 'Night', from: '#0f172a', to: '#334155' },
  { id: 'ramadan', label: 'Emerald gold', from: '#065f46', to: '#ca8a04' },
  { id: 'solid-blue', label: 'Biru solid', from: '#2590ff', to: '#2590ff' },
];

export const BANNER_ANGLES: { value: number; label: string }[] = [
  { value: 90, label: 'Kiri ke kanan' },
  { value: 135, label: 'Diagonal turun' },
  { value: 45, label: 'Diagonal naik' },
  { value: 180, label: 'Atas ke bawah' },
  { value: 270, label: 'Kanan ke kiri' },
];

const HEX_RE = /^#[0-9a-f]{6}$/i;
const TONES: BannerTextTone[] = ['auto', 'light', 'dark'];

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_RE.test(value);
}

/** Accepts "abc", "#abc", "aabbcc", "#AABBCC"; returns "#aabbcc" or null. */
export function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : null;
}

/** Same-site path (`/x`, not `//host`) or an https link. */
export function isSafeBannerUrl(url: string): boolean {
  if (url.startsWith('/')) return !url.startsWith('//') && !url.startsWith('/\\');
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isInternalBannerUrl(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//');
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const LIGHT_TEXT = '#ffffff';
const DARK_TEXT = '#0d0d12';

/** Worst-case contrast of a text colour over both gradient ends. */
export function bannerContrast(banner: Pick<AnnouncementBanner, 'colorFrom' | 'colorTo'>, tone: 'light' | 'dark'): number {
  const text = tone === 'light' ? LIGHT_TEXT : DARK_TEXT;
  return Math.min(contrastRatio(text, banner.colorFrom), contrastRatio(text, banner.colorTo));
}

export function resolveTextTone(banner: Pick<AnnouncementBanner, 'colorFrom' | 'colorTo' | 'textTone'>): 'light' | 'dark' {
  if (banner.textTone !== 'auto') return banner.textTone;
  return bannerContrast(banner, 'light') >= bannerContrast(banner, 'dark') ? 'light' : 'dark';
}

export function bannerBackground(banner: Pick<AnnouncementBanner, 'colorFrom' | 'colorTo' | 'angle'>): string {
  if (banner.colorFrom.toLowerCase() === banner.colorTo.toLowerCase()) return banner.colorFrom;
  return `linear-gradient(${banner.angle}deg, ${banner.colorFrom}, ${banner.colorTo})`;
}

export type BannerState = 'hidden' | 'scheduled' | 'live' | 'ended' | 'incomplete';

export function bannerState(banner: AnnouncementBanner, now: Date = new Date()): BannerState {
  if (!banner.enabled) return 'hidden';
  if (!banner.title.trim()) return 'incomplete';
  const t = now.getTime();
  if (banner.startsAt && t < Date.parse(banner.startsAt)) return 'scheduled';
  if (banner.endsAt && t >= Date.parse(banner.endsAt)) return 'ended';
  return 'live';
}

export function isBannerLive(banner: AnnouncementBanner, now?: Date): boolean {
  return bannerState(banner, now) === 'live';
}

/** CTA is shown only when both its label and a safe URL are set. */
export function bannerCta(banner: AnnouncementBanner): { label: string; url: string; internal: boolean } | null {
  const label = banner.ctaLabel?.trim();
  const url = banner.ctaUrl?.trim();
  if (!label || !url || !isSafeBannerUrl(url)) return null;
  return { label, url, internal: isInternalBannerUrl(url) };
}

type Result = { ok: true; banner: AnnouncementBanner } | { ok: false; errors: string[] };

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

export function validateAnnouncementBanner(input: unknown): Result {
  if (typeof input !== 'object' || input === null) return { ok: false, errors: ['Data banner tidak valid.'] };
  const raw = input as Record<string, unknown>;
  const errors: string[] = [];

  const enabled = raw.enabled === true;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length > BANNER_LIMITS.title) errors.push(`Judul: maksimal ${BANNER_LIMITS.title} karakter.`);
  if (enabled && !title) errors.push('Judul wajib diisi untuk menampilkan banner.');

  const subtitle = optionalText(raw.subtitle, BANNER_LIMITS.subtitle, 'Subjudul', errors);
  const ctaLabel = optionalText(raw.ctaLabel, BANNER_LIMITS.ctaLabel, 'Teks link', errors);
  const ctaUrl = optionalText(raw.ctaUrl, BANNER_LIMITS.url, 'URL link', errors);
  if (ctaUrl && !isSafeBannerUrl(ctaUrl)) errors.push('URL link: pakai path seperti /courses atau link https://.');
  if (!!ctaLabel !== !!ctaUrl) errors.push('Link: isi teks dan URL-nya sekaligus, atau kosongkan keduanya.');

  const iconUrl = optionalText(raw.iconUrl, BANNER_LIMITS.url, 'Ikon', errors);
  if (iconUrl && !/^https:\/\//i.test(iconUrl)) errors.push('Ikon: harus link https.');

  if (!isHexColor(raw.colorFrom)) errors.push('Warna kiri: format #rrggbb.');
  if (!isHexColor(raw.colorTo)) errors.push('Warna kanan: format #rrggbb.');
  const angle = typeof raw.angle === 'number' && Number.isFinite(raw.angle) ? Math.round(raw.angle) : NaN;
  if (Number.isNaN(angle) || angle < 0 || angle > 360) errors.push('Arah gradasi: 0-360 derajat.');
  const textTone = TONES.includes(raw.textTone as BannerTextTone) ? (raw.textTone as BannerTextTone) : null;
  if (!textTone) errors.push('Warna teks tidak dikenal.');

  const startsAt = optionalDate(raw.startsAt, 'Mulai tayang', errors);
  const endsAt = optionalDate(raw.endsAt, 'Selesai tayang', errors);
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) errors.push('Selesai tayang harus setelah mulai tayang.');

  if (errors.length) return { ok: false, errors };
  const banner: AnnouncementBanner = {
    enabled,
    title,
    colorFrom: (raw.colorFrom as string).toLowerCase(),
    colorTo: (raw.colorTo as string).toLowerCase(),
    angle,
    textTone: textTone!,
  };
  if (iconUrl) banner.iconUrl = iconUrl;
  if (subtitle) banner.subtitle = subtitle;
  if (ctaLabel && ctaUrl) {
    banner.ctaLabel = ctaLabel;
    banner.ctaUrl = ctaUrl;
  }
  if (startsAt) banner.startsAt = startsAt;
  if (endsAt) banner.endsAt = endsAt;
  return { ok: true, banner };
}

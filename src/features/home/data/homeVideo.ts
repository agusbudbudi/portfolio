// "Cara belajar di Mentor.QA" video on the landing (/). Shared by the React
// section (HomeVideoSection) and the bot HTML (api/qa-library-og.ts), so the
// VideoObject Google reads matches what visitors see. No browser-only imports;
// runtime imports keep the .js extension (the API loads this as Node ESM).
import { SITE_URL } from '../../../lib/pageSeo.js';

export const HOME_VIDEO = {
  src: '/shared/video/cara-belajar.mp4',
  poster: '/shared/img/home/cara-belajar-poster.webp',
  posterAlt: 'Cuplikan video cara belajar di Mentor.QA: lesson QA Course Junior QA Ready dengan progres modul',
  title: 'Cara belajar QA di Mentor.QA',
  description:
    'Dalam satu menit: belajar terstruktur di QA Course, praktik cari bug di aplikasi staging QA Simulator, bug report direview mentor praktisi, lalu semua hasilnya jadi portfolio dan sertifikat yang bisa diverifikasi.',
  durationSeconds: 58,
  /** ISO 8601 duration for schema.org */
  durationIso: 'PT58S',
  uploadDate: '2026-12-25T00:00:00+07:00',
} as const;

/** "0:58" */
export function formatVideoDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const homeVideoJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: HOME_VIDEO.title,
  description: HOME_VIDEO.description,
  thumbnailUrl: [`${SITE_URL}${HOME_VIDEO.poster}`],
  contentUrl: `${SITE_URL}${HOME_VIDEO.src}`,
  uploadDate: HOME_VIDEO.uploadDate,
  duration: HOME_VIDEO.durationIso,
  inLanguage: 'id',
  publisher: { '@type': 'Organization', name: 'Mentor.QA', url: `${SITE_URL}/` },
};

// Images shown in the bot HTML of static pages (api/qa-library-og.ts).
// Googlebot is rewritten to that HTML, never runs the SPA, so the <img> tags
// and alt text of the React pages are invisible to it: without this list
// Google Images only knows each page's og:image. Keep the alt text in line
// with the React components (same image, same description).
import { SITE_URL } from '../../src/lib/pageSeo.js';
import { PARTNERSHIP_GROUPS } from '../../src/features/partnership/data/partnerships.js';
import { CASE_STUDIES, HOME_PROJECT_IDS, PROJECTS } from '../../src/features/personal-portfolio/revamp/data.js';
import { CASE_STUDY_CONTENT } from '../../src/features/personal-portfolio/revamp/caseStudies.js';
import certifications from '../../src/features/personal-portfolio/data/certifications.json' with { type: 'json' };

export interface BotImage {
  /** Absolute URL, or a path on this site. */
  src: string;
  alt: string;
}

const fromData = (items: { title: string; image?: string }[]): BotImage[] =>
  items.filter((i) => i.image).map((i) => ({ src: i.image as string, alt: i.title }));

const PORTFOLIO_PHOTO = '/personal-portfolio/img/profile/id-card-agus.webp';
const projectImage = (p?: { title: string; thumbnail?: string; image?: string }): BotImage[] => {
  const src = p?.thumbnail ?? p?.image;
  return p && src ? [{ src, alt: p.title }] : [];
};

const JOURNEY_CTA: BotImage = {
  src: '/shared/img/journey/cta.webp',
  alt: 'Dua QA Engineer, salah satunya menunjukkan portfolio di tablet',
};

const PAGE_IMAGES: Record<string, BotImage[]> = {
  '/': [
    // alt = HOME_VIDEO.posterAlt (src/features/home/data/homeVideo.ts)
    { src: '/shared/img/home/cara-belajar-poster.webp', alt: 'Cuplikan video cara belajar di Mentor.QA: lesson QA Course Junior QA Ready dengan progres modul' },
    { src: '/shared/img/home/course-lesson-screen-1200.webp', alt: 'Halaman lesson QA Course Junior QA Ready di layar MacBook Pro' },
    { src: '/shared/img/home/certificate-casestudy-concave-800.webp', alt: 'Contoh studi kasus QA Course Junior QA Ready: kurikulum yang diselesaikan dan status lulus' },
    { src: '/shared/img/home/certificate-course-concave-800.webp', alt: 'Contoh sertifikat QA Course Junior QA Ready dari Mentor.QA' },
    { src: '/personal-portfolio/img/profile/profile-agus.webp', alt: 'Agus Budiman, mentor QA di Mentor.QA' },
  ],
  '/career-path': [
    { src: '/shared/img/journey/hero.webp', alt: 'Dua praktisi QA: satu memegang laptop, satu berdiri dengan tangan bersilang' },
    JOURNEY_CTA,
  ],
  '/courses': [
    // alt = HERO_ALT in CourseHeroSection.tsx
    { src: '/qa-course/img/hero-1600.webp', alt: 'Peserta QA Course tersenyum sambil belajar di laptop, dengan lanyard dan mug Mentor.QA' },
    // alt = STEPS in CourseSections.tsx (Cara kerja)
    { src: '/qa-course/screen-lesson.webp', alt: 'Halaman lesson QA Course Junior QA Ready: daftar modul di kiri, materi Cara Membaca PRD sebagai QA di kanan' },
    { src: '/qa-course/screen-mission.webp', alt: 'Misi QA Simulator SplitBill: phase Requirement Analysis, chat dari QA Lead, dan PRD di panel kanan' },
    { src: '/qa-course/screen-certificate.webp', alt: 'Contoh sertifikat QA Course Junior QA Ready yang bisa diverifikasi di mentorqa.com' },
  ],
  '/mentoring': [
    { src: '/mentoring/img/for-whom/starter.webp', alt: 'Lulusan baru memegang toga dan CV, bingung memulai karier QA' },
    { src: '/mentoring/img/for-whom/upskill.webp', alt: 'QA Engineer menunjukkan hasil automation test di laptop' },
    { src: '/mentoring/img/for-whom/interview.webp', alt: 'Kandidat QA berjas membawa CV, siap interview kerja' },
    { src: '/admin/img/image-promotion.webp', alt: 'Promo mentoring QA' },
  ],
  '/qa-simulator': [
    // alt = HERO_ALT in SimHeroSection.tsx
    { src: '/qa-simulator/img/hero.webp', alt: 'Peserta QA Simulator mengerjakan simulasi kerja QA Engineer di laptop' },
  ],
  '/produk': [
    { src: '/produk/img/hero.webp', alt: 'Dua peserta Mentor.QA belajar QA bersama di depan laptop, dengan buku Software Testing dan QA Best Practices' },
  ],
  '/kerjasama': [
    { src: '/kerjasama/img/hero.webp', alt: 'Tim Mentor.QA berdiskusi sambil melihat laptop bersama' },
    ...PARTNERSHIP_GROUPS.map((g) => ({ src: g.image, alt: g.imageAlt })),
  ],
  '/portfolio': [
    { src: '/qa-portfolio/img/project-showcase.webp', alt: 'Bagian Project Showcase pada portfolio asli' },
    { src: '/qa-portfolio/img/experience.webp', alt: 'Bagian Pengalaman Kerja pada portfolio asli' },
    { src: '/qa-portfolio/img/mentoring-benefit.webp', alt: 'Review portfolio bersama mentor QA' },
    JOURNEY_CTA,
  ],
  // Personal portfolio (src/features/personal-portfolio/revamp): alt = the project titles
  // shown on the cards; drawn illustrations (no image file) are left out.
  '/personal-portfolio': [
    { src: PORTFOLIO_PHOTO, alt: 'Agus Budiman, QA Engineer' },
    ...HOME_PROJECT_IDS.flatMap((id) => projectImage(PROJECTS.find((p) => p.id === id))),
  ],
  '/personal-portfolio/about': [{ src: PORTFOLIO_PHOTO, alt: 'Agus Budiman, QA Engineer' }, ...fromData(certifications)],
  '/personal-portfolio/projects': PROJECTS.flatMap((p) => projectImage(p)),
  '/personal-portfolio/certifications': fromData(certifications),
  // Each case study: the image its page shows (caseStudies.ts), else the image of the
  // project card that links to it.
  ...Object.fromEntries(
    CASE_STUDIES.map((c) => {
      const shown = CASE_STUDY_CONTENT[c.slug]?.image;
      return [c.path, shown ? [{ src: shown.src, alt: shown.alt }] : projectImage(PROJECTS.find((p) => p.links[0]?.href === c.path))];
    }),
  ),
};

export function pageImages(path: string): BotImage[] {
  return PAGE_IMAGES[path] ?? [];
}

export function absoluteImageUrl(src: string): string {
  return /^https?:\/\//i.test(src) ? src : `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}

// Hero cut-out per course on /courses/:slug, the same person as on the
// course's thumbnail. Alt text describes the photo in the course's context
// (what that course practises), also sent to Googlebot. A course without an entry keeps the default photo.
// Read by the course page and by the bot HTML (api/qa-library-og.ts), so keep
// it free of browser-only imports.
//
// Adding one: a transparent PNG of the person, cropped at the waist so they
// stand on the hero's bottom edge. Trim the empty margins (keep the bottom
// edge), then `cwebp -q 88 -alpha_q 100 -sharp_yuv -resize 1000 0` to
// public/qa-course/img/course-<slug>.webp (the photo shows at most 500px wide,
// so 1000px covers 2x screens) and add the entry below with its size.

export interface CourseHeroImage {
  src: string;
  /** Larger file for high-density screens (`2x`). */
  src2x?: string;
  width: number;
  height: number;
  alt: string;
}

export const DEFAULT_COURSE_HERO: CourseHeroImage = {
  src: '/qa-course/hero-junior-qa.webp',
  width: 1000,
  height: 1000,
  alt: 'Peserta QA Course memegang ponsel berisi aplikasi yang dites, dikelilingi kartu test case dan bug report',
};

const BY_SLUG: Record<string, CourseHeroImage> = {
  'junior-qa-ready': {
    src: '/qa-course/img/course-junior-qa-ready.webp',
    width: 1000,
    height: 1082,
    alt: 'Peserta Junior QA Ready melambaikan tangan sambil memegang laptop, siap belajar QA dari nol: requirement, test design, dan bug hunting',
  },
  'fintech-qa-ready': {
    src: '/qa-course/img/course-fintech-qa-ready.webp',
    width: 1000,
    height: 973,
    alt: 'Peserta Fintech QA Ready mengetik di laptop saat menguji fitur uang seperti top up dan transfer',
  },
  'ecommerce-qa-ready': {
    src: '/qa-course/img/course-ecommerce-qa-ready.webp',
    width: 1000,
    height: 1015,
    alt: 'Peserta E-commerce QA Ready menunjuk aplikasi di tablet saat mereview desain dan promo sebelum rilis kampanye',
  },
};

export function courseHeroImage(slug: string): CourseHeroImage {
  return BY_SLUG[slug] ?? DEFAULT_COURSE_HERO;
}

// Structured data and crawler HTML for the /courses landing, shared by the SPA
// (<Seo jsonLd>) and api/qa-library-og.ts (bots, Googlebot included, get server
// HTML from that function, not the SPA). Same pattern as
// qa-simulator/data/simulatorSeo.ts. Keep free of browser-only imports and keep
// runtime imports `.js` (the API runs this as Node ESM).
import { SITE_URL } from '../../../lib/pageSeo.js';
import { faqAnswerToPlainText, faqPageJsonLd } from '../../../lib/faqValidation.js';
import type { PublicFaq } from '../../../types/faq';
import type { QaCourseLevel, QaCourseSummary } from '../../../types/qaCourse';
import { coursePath } from '../lib/coursePath.js';
import {
  COURSE_COMPARE,
  COURSE_COMPARE_HEADING,
  COURSE_FINAL_CTA,
  COURSE_HERO,
  COURSE_LIST_HEADING,
  COURSE_PROOF,
  COURSE_STEPS,
  COURSE_STEPS_HEADING,
} from './landingContent.js';

const PATH = '/courses';
const PAGE_URL = `${SITE_URL}${PATH}`;
const PROVIDER = { '@type': 'Organization', name: 'Mentor.QA', url: SITE_URL } as const;

const LEVEL_SCHEMA: Record<QaCourseLevel, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const LEVEL_LABEL: Record<QaCourseLevel, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' };

/** The fields of a course summary the landing's SEO uses. */
export type CourseSeoCourse = Pick<
  QaCourseSummary,
  'slug' | 'title' | 'description' | 'level' | 'estimatedHours' | 'moduleCount' | 'articleCount' | 'missionCount'
>;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * One Course per published course in learning-path order (same order as the
 * cards), the breadcrumb, and, when given, the landing's FAQ as FAQPage. The
 * SPA leaves `faqs` out: LandingFaqSection renders its own FAQPage there.
 */
export function coursesJsonLd(description: string, courses: CourseSeoCourse[], faqs: Pick<PublicFaq, 'question' | 'answer'>[] = []): Record<string, unknown>[] {
  const path = coursePath(courses);
  return [
    ...(path.length
      ? [{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'QA Course',
        description,
        url: PAGE_URL,
        itemListElement: path.map(({ course: c }, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Course',
            name: c.title,
            description: c.description,
            url: `${PAGE_URL}/${c.slug}`,
            inLanguage: 'id',
            isAccessibleForFree: true,
            educationalLevel: LEVEL_SCHEMA[c.level],
            provider: PROVIDER,
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'IDR', category: 'Free' },
            hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: `PT${c.estimatedHours}H` },
          },
        })),
      }]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Mentor.QA', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'QA Course', item: PAGE_URL },
      ],
    },
    ...(faqs.length ? [faqPageJsonLd(faqs)] : []),
  ];
}

/**
 * Readable body for crawlers, in the landing's order and with its headings:
 * hero, the courses (with links), how it works, the comparison, FAQ, closing
 * line. Text comes from landingContent.ts (what visitors see), so the two
 * can't drift. Images are appended by the caller.
 */
export function coursesBotHtml(courses: CourseSeoCourse[], faqs: Pick<PublicFaq, 'question' | 'answer'>[] = []): string {
  const e = escapeHtml;
  const path = coursePath(courses);

  const heroHtml = `<h1>${e(`${COURSE_HERO.title} ${COURSE_HERO.titleAccent}`)}</h1><p>${e(COURSE_HERO.body)}</p><ul>${
    COURSE_HERO.assurances.map((a) => `<li>${e(a)}</li>`).join('')
  }</ul>`;

  const listHtml = path.length
    ? `<section id="course"><h2>${e(COURSE_LIST_HEADING)}</h2>${path.map(({ course: c, step, after }) => `<article><h3><a href="${PAGE_URL}/${e(c.slug)}">${e(c.title)}</a></h3><p>${e(c.description)}</p><p>${e(
      `${LEVEL_LABEL[c.level]} · ${c.moduleCount} modul · ${c.articleCount} materi · ${c.missionCount} misi · ±${c.estimatedHours} jam · Gratis`,
    )}</p><p>${e(`Langkah ${step} dari ${path.length}${after ? `, setelah ${after}` : ''}`)}</p></article>`).join('')}</section>`
    : '';

  const stepsHtml = `<section><h2>${e(COURSE_STEPS_HEADING.title)}</h2><p>${e(COURSE_STEPS_HEADING.body)}</p><ol>${
    COURSE_STEPS.map((s) => `<li><h3>${e(s.title)}</h3><p>${e(s.body)}</p></li>`).join('')
  }</ol></section>`;

  const compareHtml = `<section><h2>${e(COURSE_COMPARE_HEADING.title)}</h2><p>${e(COURSE_COMPARE_HEADING.body)}</p><table><thead><tr><th></th><th>Course pada umumnya</th><th>QA Course</th></tr></thead><tbody>${
    COURSE_COMPARE.map((r) => `<tr><th>${e(r.label)}</th><td>${e(r.typical)}</td><td>${e(r.ours)}</td></tr>`).join('')
  }</tbody></table><h3>${e(COURSE_PROOF.title)}</h3><p>${e(COURSE_PROOF.body)} <a href="${SITE_URL}/c">Cek sertifikat</a></p></section>`;

  const faqHtml = faqs.length
    ? `<section id="faq"><h2>Pertanyaan yang sering diajukan</h2>${faqs.map((f) => `<h3>${e(f.question)}</h3><p>${e(faqAnswerToPlainText(f.answer))}</p>`).join('')}</section>`
    : '';

  const finalHtml = `<section><h2>${e(COURSE_FINAL_CTA.title)}</h2><p>${e(COURSE_FINAL_CTA.body)}</p></section>`;

  return `<main>${heroHtml}${listHtml}${stepsHtml}${compareHtml}${faqHtml}${finalHtml}</main>`;
}

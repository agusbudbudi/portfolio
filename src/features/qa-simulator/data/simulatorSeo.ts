// Structured data and crawler HTML for the /qa-simulator landing, shared by
// the SPA (<Seo jsonLd>) and api/qa-library-og.ts (bots, Googlebot included,
// get server HTML from that function, not the SPA). Same pattern as
// partnership/data/partnershipSeo.ts. Keep free of browser-only imports and
// keep runtime imports `.js` (the API runs this as Node ESM).
import { SITE_URL } from '../../../lib/pageSeo.js';
import { faqAnswerToPlainText, faqPageJsonLd } from '../../../lib/faqValidation.js';
import type { PublicFaq } from '../../../types/faq';
import type { SimulatorDifficulty, SimulatorProjectSummary } from '../../../types/qaSimulator';
import {
  SIM_FEATURE_CONTENT,
  SIM_INTERVIEW_QUESTIONS,
  SIM_PHASE_STEPS,
  SIM_PORTFOLIO_CONTENTS,
  SIM_TASK_CONTENT,
} from './landingContent.js';

const PATH = '/qa-simulator';
const PAGE_URL = `${SITE_URL}${PATH}`;
const PROVIDER = { '@type': 'Organization', name: 'Mentor.QA', url: SITE_URL } as const;

const LEVEL_SCHEMA: Record<SimulatorDifficulty, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const LEVEL_LABEL: Record<SimulatorDifficulty, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' };

/** The fields of a project summary the landing's SEO uses. */
export type SimSeoProject = Pick<SimulatorProjectSummary, 'id' | 'title' | 'summary' | 'difficulty' | 'estimatedHours' | 'phaseTitles' | 'status' | 'product' | 'domain'>;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const available = (projects: SimSeoProject[]) => projects.filter((p) => p.status === 'available');

/**
 * Keeps only well-formed index entries (index.json is fetched at runtime by the
 * bot function), so one broken entry drops that project, never the page.
 */
export function validSeoProjects(raw: unknown): SimSeoProject[] {
  if (!Array.isArray(raw)) return [];
  const str = (v: unknown) => typeof v === 'string' && v.length > 0;
  return raw.filter((p): p is SimSeoProject =>
    !!p && typeof p === 'object'
    && str((p as SimSeoProject).id) && str((p as SimSeoProject).title) && str((p as SimSeoProject).summary)
    && str((p as SimSeoProject).product) && str((p as SimSeoProject).domain) && str((p as SimSeoProject).status)
    && (p as SimSeoProject).difficulty in LEVEL_SCHEMA
    && Number.isFinite((p as SimSeoProject).estimatedHours)
    && Array.isArray((p as SimSeoProject).phaseTitles) && (p as SimSeoProject).phaseTitles.every(str));
}

/**
 * One Course per available project (level and workload from the data), the
 * breadcrumb, and, when given, the landing's FAQ as FAQPage. The SPA leaves
 * `faqs` out: LandingFaqSection renders its own FAQPage there.
 */
export function simulatorJsonLd(description: string, projects: SimSeoProject[], faqs: Pick<PublicFaq, 'question' | 'answer'>[] = []): Record<string, unknown>[] {
  const list = available(projects);
  return [
    ...(list.length
      ? [{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'QA Simulator: Simulasi Kerja QA Engineer',
        description,
        url: PAGE_URL,
        itemListElement: list.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Course',
            name: p.title,
            description: p.summary,
            url: `${PAGE_URL}/${p.id}`,
            inLanguage: 'id',
            isAccessibleForFree: true,
            educationalLevel: LEVEL_SCHEMA[p.difficulty],
            // the kinds of task this project trains (the "Tugas di simulator" bento)
            teaches: SIM_TASK_CONTENT.filter((t) => (t.projects as string[]).includes(p.id)).map((t) => t.title),
            provider: PROVIDER,
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'IDR', category: 'Free' },
            hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: `PT${p.estimatedHours}H` },
          },
        })),
      }]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Mentor.QA', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'QA Simulator', item: PAGE_URL },
      ],
    },
    ...(faqs.length ? [faqPageJsonLd(faqs)] : []),
  ];
}

/**
 * Readable body for crawlers, in the landing's order and with its headings:
 * projects, tasks, how a phase runs, the case study, what comes after,
 * interview questions, FAQ. Text comes from landingContent.ts (what visitors
 * see), so the two can't drift. Images are appended by the caller.
 */
export function simulatorBotHtml(
  description: string,
  projects: SimSeoProject[],
  faqs: Pick<PublicFaq, 'question' | 'answer'>[] = [],
  /** Same rule as SimFeaturesSection: the Portfolio Review feature only while reviews are open. */
  { reviewsOpen = false }: { reviewsOpen?: boolean } = {},
): string {
  const e = escapeHtml;
  const list = available(projects);
  const taskTitle = (id: string) => SIM_TASK_CONTENT.find((t) => t.id === id)?.title;

  const projectsHtml = list.length
    ? `<section id="project"><h2>Project simulasi QA yang bisa kamu kerjakan</h2>${list.map((p) => `<article><h3><a href="${PAGE_URL}/${e(p.id)}">${e(p.title)}</a></h3><p>${e(p.summary)}</p><p>${e(`${p.product} · ${p.domain} · ${LEVEL_LABEL[p.difficulty]} · ±${p.estimatedHours} jam · ${p.phaseTitles.length} phase · Gratis`)}</p><ol>${
      p.phaseTitles.map((t) => `<li>${e(t)}</li>`).join('')
    }</ol></article>`).join('')}</section>`
    : '';

  const tasksHtml = `<section><h2>Semua tugas QA yang akan kamu kerjakan</h2><p>Dari membaca PRD sampai memutuskan rilis.</p>${SIM_TASK_CONTENT.map((t) => `<article><h3>${e(t.title)}</h3><p>${e(t.body)}</p><ul>${
    t.steps.map((s) => `<li>${e(s)}</li>`).join('')
  }</ul></article>`).join('')}</section>`;

  const stepsHtml = `<section id="cara-kerja"><h2>Setiap phase berjalan seperti sprint sungguhan</h2><ol>${SIM_PHASE_STEPS.map((s) => `<li><h3>${e(s.title)}</h3><p>${e(s.body)}</p></li>`).join('')}</ol><p>Lalu tim merespons dan phase berikutnya terbuka. Ulangi di 3 sampai 4 phase per project, sampai keputusan rilis.</p></section>`;

  const portfolioHtml = `<section id="portfolio"><h2>Selesai simulasi, langsung punya portfolio studi kasus QA</h2><ul>${SIM_PORTFOLIO_CONTENTS.map((c) => `<li><strong>${e(c.title)}</strong>: ${e(c.body)}</li>`).join('')}</ul></section>`;

  const features = SIM_FEATURE_CONTENT.filter((f) => f.id !== 'review' || reviewsOpen);
  const featuresHtml = `<section><h2>Yang kamu dapat setelah project selesai</h2>${features.map((f) => `<article><h3>${e(f.title)}</h3><p>${e(f.body)}</p><ul>${
    f.points.map((pt) => `<li>${e(pt)}</li>`).join('')
  }</ul></article>`).join('')}</section>`;

  const interviewHtml = `<section><h2>Pertanyaan interview QA yang bisa kamu jawab dengan contoh nyata</h2><ul>${SIM_INTERVIEW_QUESTIONS.map((q) => {
    const t = taskTitle(q.taskId);
    return `<li>${e(q.question)}${t ? ` (dilatih di ${e(t)})` : ''}</li>`;
  }).join('')}</ul></section>`;

  const faqHtml = faqs.length
    ? `<section id="faq"><h2>Pertanyaan yang sering diajukan</h2>${faqs.map((f) => `<h3>${e(f.question)}</h3><p>${e(faqAnswerToPlainText(f.answer))}</p>`).join('')}</section>`
    : '';

  return `<main><h1>Simulasi Kerja QA Engineer dengan Project Nyata</h1><p>${e(description)}</p>${projectsHtml}${tasksHtml}${stepsHtml}${portfolioHtml}${featuresHtml}${interviewHtml}${faqHtml}</main>`;
}

// Structured data and crawler HTML for /kerjasama, shared by the SPA (<Seo
// jsonLd>) and api/qa-library-og.ts (bots, Googlebot included, get server
// HTML from that function, not the SPA). Keep free of browser-only imports
// and keep runtime imports `.js` (the API runs this as Node ESM).
import { SITE_URL } from '../../../lib/pageSeo.js';
import { faqAnswerToPlainText } from '../../../lib/faqValidation.js';
import { PARTNERSHIP_GROUPS } from './partnerships.js';
import { PARTNERSHIP_FAQS } from './partnershipFaqs.js';

const PAGE_URL = `${SITE_URL}/kerjasama`;
const ORG = { '@type': 'Organization', name: 'Mentor.QA', url: `${SITE_URL}/`, logo: `${SITE_URL}/shared/img/mentor-logo.webp` };

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** WebPage + breadcrumb, the offers as an OfferCatalog of services, and the FAQ. */
export function partnershipJsonLd(title: string, description: string): Record<string, unknown>[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: PAGE_URL,
      inLanguage: 'id-ID',
      isPartOf: { '@type': 'WebSite', name: 'Mentor.QA', url: `${SITE_URL}/` },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Kerjasama', item: PAGE_URL },
        ],
      },
    },
    {
      '@context': 'https://schema.org',
      ...ORG,
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Kerjasama Mentor.QA',
        itemListElement: PARTNERSHIP_GROUPS.map((g) => ({
          '@type': 'OfferCatalog',
          name: g.label,
          itemListElement: g.offers.map((o) => ({
            '@type': 'Offer',
            url: `${PAGE_URL}#${o.id}`,
            itemOffered: { '@type': 'Service', name: o.title, description: o.summary, provider: ORG, areaServed: 'ID' },
          })),
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: PARTNERSHIP_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: faqAnswerToPlainText(f.a) },
      })),
    },
  ];
}

/** Readable body for crawlers: heading, every offer with its points, the FAQ. */
export function partnershipBotHtml(title: string, description: string): string {
  const groups = PARTNERSHIP_GROUPS.map((g) => `<section id="${g.id}"><h2>${escapeHtml(g.headline)}</h2><p>${escapeHtml(g.description)}</p>${
    g.offers.map((o) => `<article id="${o.id}"><h3>${escapeHtml(o.title)}</h3><p>${escapeHtml(o.summary)}</p><ul>${
      o.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')
    }</ul></article>`).join('')
  }</section>`).join('');
  const faqs = PARTNERSHIP_FAQS.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(faqAnswerToPlainText(f.a))}</p>`).join('');
  return `<main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${groups}<section><h2>Pertanyaan seputar kerjasama</h2>${faqs}</section></main>`;
}

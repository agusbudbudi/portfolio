// SEO for /gaji-qa: JSON-LD and crawler HTML, shared by the SPA (<Seo>) and
// api/qa-library-og.ts (bots, Googlebot included, never run the SPA). Every
// number comes from salarySurvey.ts and always ships with the ISQA citation.
// Keep free of browser-only imports and keep runtime imports `.js`.
import { SITE_URL, pageSeo, type PageSeo } from '../../../lib/pageSeo.js';
import {
  BENEFITS, EXPERIENCE_BANDS, FACTORS, METHOD_NOTES, OVERALL_ABOVE_11, RAISES, SALARY_FAQS, SOURCE, SURVEY_YEAR,
  THP_DISTRIBUTION, TRENDS, UPDATED_AT,
} from './salarySurvey.js';

export const SALARY_PATH = '/gaji-qa';

const ORG = { '@type': 'Organization', name: 'Mentor.QA', url: `${SITE_URL}/`, logo: `${SITE_URL}/shared/img/mentor-logo.webp` };
const ISQA = { '@type': 'Organization', name: SOURCE.publisher, url: 'https://isqa.or.id/' };

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function salarySeo(): PageSeo {
  return pageSeo('/gaji-qa');
}

const pct = (v: number) => `${String(v).replace('.', ',')}%`;

export function salaryJsonLd(): Record<string, unknown>[] {
  const seo = salarySeo();
  const url = `${SITE_URL}${SALARY_PATH}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `Gaji QA Engineer di Indonesia ${SURVEY_YEAR}`,
      description: seo.description,
      url,
      mainEntityOfPage: url,
      image: seo.image,
      inLanguage: 'id-ID',
      datePublished: UPDATED_AT,
      dateModified: UPDATED_AT,
      author: ORG,
      publisher: ORG,
      about: ['Gaji QA Engineer', 'Software testing', 'Karier QA di Indonesia'],
      isBasedOn: { '@type': 'CreativeWork', name: SOURCE.title, url: SOURCE.url, creator: ISQA },
      citation: SOURCE.citation,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'id-ID',
      url,
      mainEntity: SALARY_FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Gaji QA', item: url },
      ],
    },
  ];
}

const link = (path: string, text: string) => `<a href="${path.startsWith('http') ? path : `${SITE_URL}${path}`}">${escapeHtml(text)}</a>`;
const list = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')
  }</tbody></table>`;

export function salaryBotHtml(): string {
  const seo = salarySeo();
  const source = `<p>Sumber: ${link(SOURCE.url, SOURCE.title)} oleh ${escapeHtml(SOURCE.publisher)}. Kutipan: ${escapeHtml(SOURCE.citation)}</p>`;
  return `<main><nav>${link('/', 'Beranda')} / Gaji QA</nav><article>`
    + `<h1>Gaji QA Engineer di Indonesia ${SURVEY_YEAR}</h1><p>${escapeHtml(seo.description)}</p>${source}`
    + `<h2>Median gaji QA: Rp8-11 juta per bulan</h2>`
    + `<p>${OVERALL_ABOVE_11.value}% (${OVERALL_ABOVE_11.count} dari ${OVERALL_ABOVE_11.n} orang) menerima Rp11 juta ke atas.</p>`
    + `<h3>Sebaran take-home pay per bulan (n=${SOURCE.salaryRespondents})</h3>`
    + table(['Rentang', 'Responden'], THP_DISTRIBUTION.map((b) => [b.label, pct(b.value)]))
    + `<h2>Gaji QA per lama pengalaman</h2>`
    + table(['Pengalaman', 'Median take-home pay', 'n'], EXPERIENCE_BANDS.map((b) => [b.label, b.median, String(b.n)]))
    + EXPERIENCE_BANDS.map((b) => `<h3>${escapeHtml(b.label)}: ${escapeHtml(b.median)}</h3><p>${escapeHtml(b.focus)}</p><p>${link(b.next.to, b.next.label)}</p>`).join('')
    + `<h2>Apa yang berhubungan dengan gaji Rp11 juta ke atas</h2>`
    + FACTORS.map((f) => `<h3>${escapeHtml(f.title)}</h3>${table(['Grup', 'Rp11 juta ke atas'], f.bars.map((b) => [b.n ? `${b.label} (n=${b.n})` : b.label, pct(b.value)]))}${f.note ? `<p>${escapeHtml(f.note)}</p>` : ''}`).join('')
    + `<h2>Kenaikan gaji 12 bulan terakhir</h2>` + table(['Kenaikan', 'Responden'], RAISES.map((b) => [b.label, pct(b.value)]))
    + `<h2>Benefit di luar gaji pokok</h2>` + table(['Benefit', 'Responden'], BENEFITS.map((b) => [b.label, pct(b.value)]))
    + `<h2>2024 vs 2026</h2>` + table(['', '2024', '2026'], TRENDS.map((t) => [t.label, t.before, t.after]))
    + `<h2>Pertanyaan umum</h2>` + SALARY_FAQS.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join('')
    + `<h2>Metodologi</h2>${list(METHOD_NOTES.map(escapeHtml))}${source}`
    + `<h2>Langkah berikutnya</h2>${list([
      link('/courses', 'QA Course gratis'),
      link('/qa-simulator', 'QA Simulator: praktik kerja QA'),
      link('/interview-qa', 'Pertanyaan interview QA dan contoh jawabannya'),
      link('/glosarium-qa', 'Glosarium QA'),
      link('/mentoring', 'Mentoring 1-on-1 dengan praktisi QA'),
    ])}`
    + `</article></main>`;
}

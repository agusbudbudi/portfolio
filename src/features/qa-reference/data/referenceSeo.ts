// SEO for /glosarium-qa and /interview-qa (index + one page per item):
// page copy, JSON-LD and crawler HTML, shared by the SPA (<Seo>) and
// api/qa-library-og.ts (bots, Googlebot included, get server HTML from that
// function, not the SPA). Keep free of browser-only imports and keep runtime
// imports `.js` (the API runs this as Node ESM).
import { SITE_URL, ogImageUrl, pageSeo, type PageSeo } from '../../../lib/pageSeo.js';
import { ARTICLE_TITLES, PRACTICE_PROJECTS } from './articleLinks.js';
import {
  GLOSSARY_CATEGORIES, GLOSSARY_CATEGORY_LABEL, GLOSSARY_TERMS, findGlossaryTerm, type GlossaryTerm,
} from './glossary.js';
import {
  INTERVIEW_CATEGORIES, INTERVIEW_CATEGORY_LABEL, INTERVIEW_LEVEL_LABEL, INTERVIEW_QUESTIONS, findInterviewQuestion,
  type InterviewQuestion,
} from './interviewQuestions.js';

export const GLOSSARY_PATH = '/glosarium-qa';
export const INTERVIEW_PATH = '/interview-qa';

export const glossaryTermPath = (slug: string) => `${GLOSSARY_PATH}/${slug}`;
export const interviewQuestionPath = (slug: string) => `${INTERVIEW_PATH}/${slug}`;
export const articlePath = (slug: string) => `/qa-library/${slug}`;
export const practicePath = (projectId: string) => `/qa-simulator/${projectId}`;

const ORG = { '@type': 'Organization', name: 'Mentor.QA', url: `${SITE_URL}/`, logo: `${SITE_URL}/shared/img/mentor-logo.webp` };
const GLOSSARY_SET_ID = `${SITE_URL}${GLOSSARY_PATH}#glosarium`;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Term name without the bracketed abbreviation: "Quality Assurance (QA)" → "Quality Assurance". */
const plainTerm = (t: GlossaryTerm) => t.term.replace(/\s*\(.*\)\s*$/, '');

const breadcrumb = (items: { name: string; path: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Beranda', path: '/' }, ...items].map((it, i) => ({
    '@type': 'ListItem', position: i + 1, name: it.name, item: `${SITE_URL}${it.path}`,
  })),
});

// ---- Page copy --------------------------------------------------------------

export function glossaryIndexSeo(): PageSeo {
  return pageSeo('/glosarium-qa');
}

export function glossaryTermSeo(t: GlossaryTerm): PageSeo {
  const name = plainTerm(t);
  return {
    path: glossaryTermPath(t.slug),
    title: `Apa itu ${name}? Pengertian & Contoh | Glosarium QA`,
    description: clip(t.short, 158),
    shareTitle: `Apa itu ${name}?`,
    shareDescription: clip(t.short, 200),
    image: ogImageUrl('glosarium-qa'),
  };
}

export function interviewIndexSeo(): PageSeo {
  return pageSeo('/interview-qa');
}

export function interviewQuestionSeo(q: InterviewQuestion): PageSeo {
  return {
    path: interviewQuestionPath(q.slug),
    title: `${clip(q.question, 72)} | Contoh Jawaban Interview QA`,
    description: clip(`${q.intent} Lihat contoh jawaban dan poin yang dinilai.`, 158),
    shareTitle: q.question,
    shareDescription: clip(q.intent, 200),
    image: ogImageUrl('interview-qa'),
  };
}

// ---- Related items ----------------------------------------------------------

export const relatedTerms = (slugs: string[]) =>
  slugs.map(findGlossaryTerm).filter((t): t is GlossaryTerm => !!t);

/** Interview questions that use this term (term page → interview pages). */
export const questionsForTerm = (slug: string) => INTERVIEW_QUESTIONS.filter((q) => q.terms.includes(slug));

/** Other questions of the same category, then of the same level. */
export function relatedQuestions(q: InterviewQuestion, limit = 4): InterviewQuestion[] {
  const others = INTERVIEW_QUESTIONS.filter((o) => o.slug !== q.slug);
  const same = others.filter((o) => o.category === q.category);
  const rest = others.filter((o) => o.category !== q.category && o.level === q.level);
  return [...same, ...rest].slice(0, limit);
}

export const articleLinks = (slugs: string[] = []) =>
  slugs.filter((s) => ARTICLE_TITLES[s]).map((s) => ({ slug: s, title: ARTICLE_TITLES[s] }));

/** Sample answer as one plain string (FAQPage answer text). */
export const answerText = (q: InterviewQuestion) => q.answer.join(' ');

// ---- JSON-LD ----------------------------------------------------------------

export function glossaryIndexJsonLd(): Record<string, unknown>[] {
  const seo = glossaryIndexSeo();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTermSet',
      '@id': GLOSSARY_SET_ID,
      name: 'Glosarium QA',
      description: seo.description,
      url: `${SITE_URL}${GLOSSARY_PATH}`,
      inLanguage: 'id-ID',
      publisher: ORG,
      hasDefinedTerm: GLOSSARY_TERMS.map((t) => ({
        '@type': 'DefinedTerm',
        name: t.term,
        description: t.short,
        url: `${SITE_URL}${glossaryTermPath(t.slug)}`,
      })),
    },
    { '@context': 'https://schema.org', ...breadcrumb([{ name: 'Glosarium QA', path: GLOSSARY_PATH }]) },
  ];
}

export function glossaryTermJsonLd(t: GlossaryTerm): Record<string, unknown>[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTerm',
      name: t.term,
      alternateName: t.aka,
      description: t.short,
      url: `${SITE_URL}${glossaryTermPath(t.slug)}`,
      inLanguage: 'id-ID',
      inDefinedTermSet: { '@type': 'DefinedTermSet', '@id': GLOSSARY_SET_ID, name: 'Glosarium QA', url: `${SITE_URL}${GLOSSARY_PATH}` },
    },
    {
      '@context': 'https://schema.org',
      ...breadcrumb([{ name: 'Glosarium QA', path: GLOSSARY_PATH }, { name: plainTerm(t), path: glossaryTermPath(t.slug) }]),
    },
    ...(t.faqs?.length
      ? [{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        inLanguage: 'id-ID',
        url: `${SITE_URL}${glossaryTermPath(t.slug)}`,
        mainEntity: t.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }]
      : []),
  ];
}

/** Heading of the comparison block: "Beda Smoke Testing dan Sanity Testing". */
export const compareTitle = (t: GlossaryTerm) => (t.compare ? `Beda ${plainTerm(t)} dan ${t.compare.other}` : '');

export function interviewIndexJsonLd(): Record<string, unknown>[] {
  const seo = interviewIndexSeo();
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: seo.title,
      description: seo.description,
      url: `${SITE_URL}${INTERVIEW_PATH}`,
      inLanguage: 'id-ID',
      publisher: ORG,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: INTERVIEW_QUESTIONS.length,
        itemListElement: INTERVIEW_QUESTIONS.map((q, i) => ({
          '@type': 'ListItem', position: i + 1, name: q.question, url: `${SITE_URL}${interviewQuestionPath(q.slug)}`,
        })),
      },
    },
    { '@context': 'https://schema.org', ...breadcrumb([{ name: 'Interview QA', path: INTERVIEW_PATH }]) },
  ];
}

export function interviewQuestionJsonLd(q: InterviewQuestion): Record<string, unknown>[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'id-ID',
      url: `${SITE_URL}${interviewQuestionPath(q.slug)}`,
      mainEntity: [{ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: answerText(q) } }],
    },
    {
      '@context': 'https://schema.org',
      ...breadcrumb([{ name: 'Interview QA', path: INTERVIEW_PATH }, { name: q.question, path: interviewQuestionPath(q.slug) }]),
    },
  ];
}

// ---- Crawler HTML -----------------------------------------------------------

const link = (path: string, text: string) => `<a href="${SITE_URL}${path}">${escapeHtml(text)}</a>`;
const list = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '');

function articlesHtml(slugs?: string[]): string {
  const items = articleLinks(slugs);
  return items.length ? `<h2>Materi lanjutan</h2>${list(items.map((a) => link(articlePath(a.slug), a.title)))}` : '';
}

function practiceHtml(projectId?: string): string {
  const p = projectId ? PRACTICE_PROJECTS[projectId] : undefined;
  return p ? `<p>Latihan langsung di QA Simulator: ${link(practicePath(projectId!), p.title)}.</p>` : '';
}

export function glossaryIndexBotHtml(): string {
  const seo = glossaryIndexSeo();
  const groups = GLOSSARY_CATEGORIES.map((c) => {
    const terms = GLOSSARY_TERMS.filter((t) => t.category === c);
    return terms.length
      ? `<section><h2>${escapeHtml(GLOSSARY_CATEGORY_LABEL[c])}</h2><dl>${
        terms.map((t) => `<dt>${link(glossaryTermPath(t.slug), t.term)}</dt><dd>${escapeHtml(t.short)}</dd>`).join('')
      }</dl></section>`
      : '';
  }).join('');
  return `<main><h1>Glosarium QA</h1><p>${escapeHtml(seo.description)}</p>${groups}<p>${link(INTERVIEW_PATH, 'Pertanyaan interview QA dan contoh jawabannya')}</p></main>`;
}

export function glossaryTermBotHtml(t: GlossaryTerm): string {
  const related = relatedTerms(t.related);
  const questions = questionsForTerm(t.slug);
  return `<main><nav>${link(GLOSSARY_PATH, 'Glosarium QA')} / ${escapeHtml(GLOSSARY_CATEGORY_LABEL[t.category])}</nav>`
    + `<article><h1>Apa itu ${escapeHtml(plainTerm(t))}?</h1>`
    + (t.aka?.length ? `<p>Disebut juga: ${escapeHtml(t.aka.join(', '))}</p>` : '')
    + `<p><strong>${escapeHtml(t.short)}</strong></p>`
    + t.body.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
    + (t.why?.length ? `<h2>Kenapa ${escapeHtml(plainTerm(t))} penting</h2>${list(t.why.map(escapeHtml))}` : '')
    + (t.steps?.length ? `<h2>${escapeHtml(t.stepsTitle ?? 'Cara melakukannya')}</h2><ol>${t.steps.map((st) => `<li><strong>${escapeHtml(st.title)}</strong>. ${escapeHtml(st.detail)}</li>`).join('')}</ol>` : '')
    + (t.example ? `<h2>Contoh</h2><p>${escapeHtml(t.example)}</p>` : '')
    + (t.mistakes?.length ? `<h2>Kesalahan umum</h2>${list(t.mistakes.map(escapeHtml))}` : '')
    + (t.compare
      ? `<h2>${escapeHtml(compareTitle(t))}</h2><table><thead><tr><th></th><th>${escapeHtml(plainTerm(t))}</th><th>${t.compare.slug ? link(glossaryTermPath(t.compare.slug), t.compare.other) : escapeHtml(t.compare.other)}</th></tr></thead><tbody>${
        t.compare.rows.map((row) => `<tr><td>${escapeHtml(row.aspect)}</td><td>${escapeHtml(row.self)}</td><td>${escapeHtml(row.other)}</td></tr>`).join('')
      }</tbody></table>`
      : '')
    + (t.faqs?.length ? `<h2>Pertanyaan umum</h2>${t.faqs.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join('')}` : '')
    + (related.length ? `<h2>Istilah terkait</h2>${list(related.map((r) => link(glossaryTermPath(r.slug), r.term)))}` : '')
    + (questions.length ? `<h2>Muncul di pertanyaan interview</h2>${list(questions.map((q) => link(interviewQuestionPath(q.slug), q.question)))}` : '')
    + articlesHtml(t.articles)
    + practiceHtml(t.practice)
    + `<p>${link('/courses', 'Belajar QA terarah di QA Course gratis')}</p>`
    + `</article></main>`;
}

export function interviewIndexBotHtml(): string {
  const seo = interviewIndexSeo();
  const groups = INTERVIEW_CATEGORIES.map((c) => {
    const qs = INTERVIEW_QUESTIONS.filter((q) => q.category === c);
    return qs.length
      ? `<section><h2>${escapeHtml(INTERVIEW_CATEGORY_LABEL[c])}</h2>${
        qs.map((q) => `<h3>${link(interviewQuestionPath(q.slug), q.question)}</h3><p>${escapeHtml(q.intent)}</p>`).join('')
      }</section>`
      : '';
  }).join('');
  return `<main><h1>Pertanyaan Interview QA Engineer</h1><p>${escapeHtml(seo.description)}</p>${groups}<p>${link(GLOSSARY_PATH, 'Glosarium QA: istilah testing dan contohnya')}</p></main>`;
}

export function interviewQuestionBotHtml(q: InterviewQuestion): string {
  const terms = relatedTerms(q.terms);
  return `<main><nav>${link(INTERVIEW_PATH, 'Interview QA')} / ${escapeHtml(INTERVIEW_CATEGORY_LABEL[q.category])}</nav>`
    + `<article><h1>${escapeHtml(q.question)}</h1>`
    + `<p>Level: ${INTERVIEW_LEVEL_LABEL[q.level]}</p>`
    + `<h2>Yang dicari pewawancara</h2><p>${escapeHtml(q.intent)}</p>`
    + `<h2>Poin yang dinilai</h2>${list(q.points.map(escapeHtml))}`
    + `<h2>Contoh jawaban</h2>${q.answer.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}`
    + `<h2>Jawaban yang sebaiknya dihindari</h2>${list(q.mistakes.map(escapeHtml))}`
    + (terms.length ? `<h2>Istilah terkait</h2>${list(terms.map((t) => link(glossaryTermPath(t.slug), t.term)))}` : '')
    + articlesHtml(q.articles)
    + practiceHtml(q.practice)
    + `<h2>Pertanyaan lain</h2>${list(relatedQuestions(q).map((o) => link(interviewQuestionPath(o.slug), o.question)))}`
    + `</article></main>`;
}

// ---- Lookups for the bot handler and sitemap --------------------------------

export { findGlossaryTerm, findInterviewQuestion };

/** Every reference URL (sitemap). */
export function referencePaths(): string[] {
  return [
    GLOSSARY_PATH,
    ...GLOSSARY_TERMS.map((t) => glossaryTermPath(t.slug)),
    INTERVIEW_PATH,
    ...INTERVIEW_QUESTIONS.map((q) => interviewQuestionPath(q.slug)),
  ];
}

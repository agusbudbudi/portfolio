import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTICLE_TITLES, PRACTICE_PROJECTS } from './articleLinks';
import { GLOSSARY_CATEGORIES, GLOSSARY_TERMS } from './glossary';
import { GLOSSARY_DETAILS } from './glossaryDetails';
import { INTERVIEW_CATEGORIES, INTERVIEW_QUESTIONS } from './interviewQuestions';
import {
  glossaryIndexBotHtml, glossaryIndexJsonLd, glossaryTermBotHtml, glossaryTermJsonLd, glossaryTermSeo,
  interviewIndexBotHtml, interviewIndexJsonLd, interviewQuestionBotHtml, interviewQuestionJsonLd, interviewQuestionSeo,
  questionsForTerm, referencePaths, relatedQuestions,
} from './referenceSeo';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const termSlugs = new Set(GLOSSARY_TERMS.map((t) => t.slug));

/** Every string in the data, for copy rules. */
const allCopy = JSON.stringify([GLOSSARY_TERMS, INTERVIEW_QUESTIONS, ARTICLE_TITLES, PRACTICE_PROJECTS]);

describe('glossary data', () => {
  it('has unique, URL-safe slugs', () => {
    expect(termSlugs.size).toBe(GLOSSARY_TERMS.length);
    for (const t of GLOSSARY_TERMS) expect(t.slug).toMatch(SLUG);
  });

  it('only references terms, articles and projects that exist', () => {
    for (const t of GLOSSARY_TERMS) {
      for (const r of t.related) expect(termSlugs.has(r), `${t.slug} → ${r}`).toBe(true);
      expect(t.related).not.toContain(t.slug);
      for (const a of t.articles ?? []) expect(ARTICLE_TITLES[a], `${t.slug} → article ${a}`).toBeDefined();
      if (t.practice) expect(PRACTICE_PROJECTS[t.practice]).toBeDefined();
    }
  });

  it('puts every term in a known category, with every category used', () => {
    for (const c of GLOSSARY_CATEGORIES) expect(GLOSSARY_TERMS.some((t) => t.category === c), c).toBe(true);
  });

  it('gives every term a definition short enough for a meta description and a body', () => {
    for (const t of GLOSSARY_TERMS) {
      expect(t.short.length, t.slug).toBeGreaterThan(40);
      expect(t.body.length, t.slug).toBeGreaterThan(0);
    }
  });
});

describe('glossary details (deeper sections)', () => {
  const words = (t: (typeof GLOSSARY_TERMS)[number]) => [
    t.short, ...t.body, t.example ?? '', ...(t.why ?? []),
    ...(t.steps ?? []).flatMap((st) => [st.title, st.detail]), ...(t.mistakes ?? []),
    ...(t.compare?.rows ?? []).flatMap((r) => [r.aspect, r.self, r.other]),
    ...(t.faqs ?? []).flatMap((f) => [f.q, f.a]),
  ].join(' ').split(/\s+/).filter(Boolean).length;

  it('only adds details to terms that exist, and compare links point at real terms', () => {
    for (const slug of Object.keys(GLOSSARY_DETAILS)) expect(termSlugs.has(slug), slug).toBe(true);
    for (const t of GLOSSARY_TERMS) {
      if (t.compare?.slug) {
        expect(termSlugs.has(t.compare.slug), `${t.slug} → compare ${t.compare.slug}`).toBe(true);
        expect(t.compare.slug).not.toBe(t.slug);
      }
    }
  });

  it('gives every detailed term the full set and at least 300 words', () => {
    for (const slug of Object.keys(GLOSSARY_DETAILS)) {
      const t = GLOSSARY_TERMS.find((x) => x.slug === slug)!;
      expect(t.why?.length, slug).toBeGreaterThan(1);
      expect(t.steps?.length, slug).toBeGreaterThan(2);
      expect(t.mistakes?.length, slug).toBeGreaterThan(1);
      expect(t.faqs?.length, slug).toBeGreaterThan(1);
      expect(words(t), slug).toBeGreaterThanOrEqual(300);
    }
  });

  it('adds a FAQPage and renders the new sections for bots', () => {
    const t = GLOSSARY_TERMS.find((x) => x.slug === 'smoke-testing')!;
    const ld = glossaryTermJsonLd(t);
    const faq = ld.find((x) => x['@type'] === 'FAQPage')!;
    expect((faq.mainEntity as unknown[]).length).toBe(t.faqs!.length);
    const html = glossaryTermBotHtml(t);
    expect(html).toContain('<h2>Kenapa Smoke Testing penting</h2>');
    expect(html).toContain('<h2>Cara melakukannya</h2>');
    expect(html).toContain('<h2>Beda Smoke Testing dan Sanity Testing</h2>');
    expect(html).toContain('/glosarium-qa/sanity-testing"');
    expect(html).toContain('<h2>Pertanyaan umum</h2>');
  });

  it('keeps a short term page without FAQPage', () => {
    const t = GLOSSARY_TERMS.find((x) => !x.faqs)!;
    expect(glossaryTermJsonLd(t).some((x) => x['@type'] === 'FAQPage')).toBe(false);
  });
});

describe('interview data', () => {
  it('has unique, URL-safe slugs', () => {
    expect(new Set(INTERVIEW_QUESTIONS.map((q) => q.slug)).size).toBe(INTERVIEW_QUESTIONS.length);
    for (const q of INTERVIEW_QUESTIONS) expect(q.slug).toMatch(SLUG);
  });

  it('only references terms, articles and projects that exist', () => {
    for (const q of INTERVIEW_QUESTIONS) {
      expect(q.terms.length, q.slug).toBeGreaterThan(0);
      for (const t of q.terms) expect(termSlugs.has(t), `${q.slug} → ${t}`).toBe(true);
      for (const a of q.articles ?? []) expect(ARTICLE_TITLES[a], `${q.slug} → article ${a}`).toBeDefined();
      if (q.practice) expect(PRACTICE_PROJECTS[q.practice]).toBeDefined();
    }
  });

  it('has an answer, key points and mistakes for every question, and every category used', () => {
    for (const q of INTERVIEW_QUESTIONS) {
      expect(q.answer.length, q.slug).toBeGreaterThan(0);
      expect(q.points.length, q.slug).toBeGreaterThan(1);
      expect(q.mistakes.length, q.slug).toBeGreaterThan(0);
    }
    for (const c of INTERVIEW_CATEGORIES) expect(INTERVIEW_QUESTIONS.some((q) => q.category === c), c).toBe(true);
  });
});

describe('copy rules', () => {
  it('never uses an em dash', () => {
    expect(allCopy).not.toContain('—');
  });
});

describe('article links', () => {
  it('point at real library articles (slug in content/qa-course frontmatter)', () => {
    const root = resolve(__dirname, '../../../../content/qa-course');
    const slugs = new Set<string>();
    for (const dir of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      for (const f of readdirSync(resolve(root, dir.name)).filter((n) => /^\d+-.+\.md$/.test(n))) {
        const m = /^slug:\s*(.+)$/m.exec(readFileSync(resolve(root, dir.name, f), 'utf8'));
        if (m) slugs.add(m[1].trim());
      }
    }
    for (const slug of Object.keys(ARTICLE_TITLES)) expect(slugs.has(slug), slug).toBe(true);
  });
});

describe('page copy', () => {
  it('builds a term title as a "what is" question without the abbreviation', () => {
    const t = GLOSSARY_TERMS.find((x) => x.slug === 'boundary-value-analysis')!;
    expect(glossaryTermSeo(t).title).toBe('Apa itu Boundary Value Analysis? Pengertian & Contoh | Glosarium QA');
    expect(glossaryTermSeo(t).path).toBe('/glosarium-qa/boundary-value-analysis');
  });

  it('keeps descriptions within a search snippet', () => {
    for (const t of GLOSSARY_TERMS) expect(glossaryTermSeo(t).description.length).toBeLessThanOrEqual(158);
    for (const q of INTERVIEW_QUESTIONS) expect(interviewQuestionSeo(q).description.length).toBeLessThanOrEqual(158);
  });
});

describe('related items', () => {
  it('finds interview questions that use a term', () => {
    expect(questionsForTerm('severity').map((q) => q.slug)).toContain('beda-severity-dan-priority');
  });

  it('suggests other questions of the same category first, never the question itself', () => {
    const q = INTERVIEW_QUESTIONS.find((x) => x.slug === 'beda-severity-dan-priority')!;
    const related = relatedQuestions(q);
    expect(related.map((r) => r.slug)).not.toContain(q.slug);
    expect(related[0].category).toBe('bug');
    expect(related.length).toBeLessThanOrEqual(4);
  });
});

describe('structured data', () => {
  it('lists every term in the DefinedTermSet', () => {
    const [set, crumbs] = glossaryIndexJsonLd();
    expect(set['@type']).toBe('DefinedTermSet');
    expect((set.hasDefinedTerm as unknown[]).length).toBe(GLOSSARY_TERMS.length);
    expect(crumbs['@type']).toBe('BreadcrumbList');
  });

  it('links a term to its set and gives a breadcrumb', () => {
    const [term, crumbs] = glossaryTermJsonLd(GLOSSARY_TERMS[0]);
    expect(term['@type']).toBe('DefinedTerm');
    expect((term.inDefinedTermSet as Record<string, unknown>)['@id']).toBe('https://www.mentorqa.com/glosarium-qa#glosarium');
    expect((crumbs.itemListElement as unknown[]).length).toBe(3);
  });

  it('marks a question page as one Question with the sample answer', () => {
    const q = INTERVIEW_QUESTIONS[0];
    const [faq] = interviewQuestionJsonLd(q);
    const [main] = faq.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(main.name).toBe(q.question);
    expect(main.acceptedAnswer.text).toBe(q.answer.join(' '));
  });

  it('lists every question on the interview index', () => {
    const [page] = interviewIndexJsonLd();
    expect((page.mainEntity as { numberOfItems: number }).numberOfItems).toBe(INTERVIEW_QUESTIONS.length);
  });
});

describe('crawler HTML', () => {
  it('links every term from the glossary index', () => {
    const html = glossaryIndexBotHtml();
    for (const t of GLOSSARY_TERMS) expect(html).toContain(`/glosarium-qa/${t.slug}"`);
  });

  it('shows the definition, example and links on a term page', () => {
    const t = GLOSSARY_TERMS.find((x) => x.slug === 'severity')!;
    const html = glossaryTermBotHtml(t);
    expect(html).toContain('<h1>Apa itu Severity?</h1>');
    expect(html).toContain('/qa-library/severity-vs-priority');
    expect(html).toContain('/interview-qa/beda-severity-dan-priority');
    expect(html).toContain('/qa-simulator/splitbill');
  });

  it('links every question from the interview index', () => {
    const html = interviewIndexBotHtml();
    for (const q of INTERVIEW_QUESTIONS) expect(html).toContain(`/interview-qa/${q.slug}"`);
  });

  it('shows answer, points and mistakes on a question page, escaped', () => {
    const q = INTERVIEW_QUESTIONS.find((x) => x.slug === 'beda-status-code-401-dan-403')!;
    const html = interviewQuestionBotHtml(q);
    expect(html).toContain('<h2>Contoh jawaban</h2>');
    expect(html).toContain('<h2>Poin yang dinilai</h2>');
    expect(html).toContain('/glosarium-qa/http-status-code');
    expect(interviewQuestionBotHtml({ ...q, question: '<b>x</b>' })).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('referencePaths', () => {
  it('has both indexes and one path per item', () => {
    const paths = referencePaths();
    expect(paths).toContain('/glosarium-qa');
    expect(paths).toContain('/interview-qa');
    expect(paths.length).toBe(2 + GLOSSARY_TERMS.length + INTERVIEW_QUESTIONS.length);
  });
});

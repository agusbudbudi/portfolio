import { describe, expect, it } from 'vitest';
import {
  BENEFITS, EXPERIENCE_BANDS, FACTORS, MEDIAN_BUCKET, RAISES, SALARY_FAQS, SOURCE, THP_DISTRIBUTION, TRENDS,
} from './salarySurvey';
import { salaryBotHtml, salaryJsonLd, salarySeo } from './salarySeo';

const allCopy = JSON.stringify([EXPERIENCE_BANDS, FACTORS, RAISES, BENEFITS, TRENDS, SALARY_FAQS, SOURCE, salarySeo()]);

describe('salary data', () => {
  it('distribution adds up to 100% and the median bucket holds the 50th percentile', () => {
    const total = THP_DISTRIBUTION.reduce((s, b) => s + b.value, 0);
    expect(total).toBeCloseTo(100, 0);
    const below = THP_DISTRIBUTION.slice(0, MEDIAN_BUCKET).reduce((s, b) => s + b.value, 0);
    expect(below).toBeLessThan(50);
    expect(below + THP_DISTRIBUTION[MEDIAN_BUCKET].value).toBeGreaterThanOrEqual(50);
  });

  it('experience bands are ordered and their n adds up to the salary respondents', () => {
    expect(EXPERIENCE_BANDS.reduce((s, b) => s + b.n, 0)).toBe(SOURCE.salaryRespondents);
    for (let i = 1; i < EXPERIENCE_BANDS.length; i++) expect(EXPERIENCE_BANDS[i].low).toBeGreaterThanOrEqual(EXPERIENCE_BANDS[i - 1].low);
  });

  it('every next step is an internal path', () => {
    for (const b of EXPERIENCE_BANDS) expect(b.next.to).toMatch(/^\/[a-z]/);
  });

  it('shares are percentages', () => {
    for (const f of FACTORS) {
      for (const b of f.bars) {
        expect(b.value).toBeGreaterThan(0);
        expect(b.value).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('copy rules', () => {
  it('never uses an em dash', () => {
    expect(allCopy).not.toContain('—');
  });

  it('keeps the description within a search snippet', () => {
    expect(salarySeo().description.length).toBeLessThanOrEqual(158);
    expect(salarySeo().title.length).toBeLessThanOrEqual(70);
  });
});

describe('structured data', () => {
  it('credits ISQA as the source and lists every FAQ', () => {
    const [article, faq, crumbs] = salaryJsonLd();
    expect(article['@type']).toBe('Article');
    expect((article.isBasedOn as { url: string }).url).toBe(SOURCE.url);
    expect(article.citation).toBe(SOURCE.citation);
    expect((faq.mainEntity as unknown[]).length).toBe(SALARY_FAQS.length);
    expect(crumbs['@type']).toBe('BreadcrumbList');
  });
});

describe('crawler HTML', () => {
  it('has the headline numbers, tables, source link and citation', () => {
    const html = salaryBotHtml();
    expect(html).toContain('<h1>Gaji QA Engineer di Indonesia 2026</h1>');
    expect(html).toContain('Rp8-11 juta');
    expect(html).toContain('<table>');
    expect(html).toContain(`href="${SOURCE.url}"`);
    expect(html).toContain(SOURCE.citation);
    for (const b of EXPERIENCE_BANDS) expect(html).toContain(b.median);
    for (const f of SALARY_FAQS) expect(html).toContain(f.q);
  });
});

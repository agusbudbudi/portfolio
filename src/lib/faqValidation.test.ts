import { describe, expect, it } from 'vitest';
import {
  compareFaqs, faqAnswerToPlainText, faqPageJsonLd, faqSlugify, faqsForLanding, publishedLandingCounts, validateFaq,
  validateFaqPatch,
} from './faqValidation';
import { FAQ_SNAPSHOT } from '../features/faq/data/faqSnapshot';
import { FAQ_CATEGORIES } from '../types/faq';

const valid = {
  question: '  Apakah QA Course   gratis? ',
  answer: 'Ya, **gratis**.\r\n\r\n- Materi\n- Misi praktik',
  category: 'qa-course',
  status: 'published',
  landings: ['programs', 'courses', 'courses'],
};

describe('validateFaq', () => {
  it('normalizes a valid FAQ', () => {
    const result = validateFaq(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.faq).toEqual({
      slug: 'apakah-qa-course-gratis',
      category: 'qa-course',
      question: 'Apakah QA Course gratis?',
      answer: 'Ya, **gratis**.\n\n- Materi\n- Misi praktik',
      status: 'published',
      // deduped, canonical order
      landings: ['courses', 'programs'],
    });
  });

  it('keeps an explicit slug', () => {
    const result = validateFaq({ ...valid, slug: 'qa-course-gratis' });
    expect(result.ok && result.faq.slug).toBe('qa-course-gratis');
  });

  it('rejects bad fields with readable errors', () => {
    const result = validateFaq({ question: 'Hi', answer: 'short', category: 'program', status: 'live', slug: 'Bad Slug', landings: ['nowhere'] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(6);
  });

  it('rejects raw HTML in the answer', () => {
    const result = validateFaq({ ...valid, answer: 'Klik <a href="x">di sini</a> untuk daftar.' });
    expect(result.ok).toBe(false);
  });

  it('allows a less-than sign that is not a tag', () => {
    expect(validateFaq({ ...valid, answer: 'Durasi sesi < 60 menit, biasanya cukup.' }).ok).toBe(true);
  });
});

describe('validateFaqPatch', () => {
  it('accepts status and landings', () => {
    expect(validateFaqPatch({ status: 'draft', landings: ['home'] })).toEqual({ ok: true, patch: { status: 'draft', landings: ['home'] } });
  });
  it('rejects an empty patch', () => {
    expect(validateFaqPatch({}).ok).toBe(false);
  });
});

describe('helpers', () => {
  it('slugifies accents and caps the length without a trailing dash', () => {
    expect(faqSlugify('Café & QA: apa bedanya?')).toBe('cafe-qa-apa-bedanya');
    const long = faqSlugify('a '.repeat(60));
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long.endsWith('-')).toBe(false);
  });

  it('turns light markdown into plain text', () => {
    expect(faqAnswerToPlainText('**Ya**, lihat [halaman harga](/mentoring#pricing) dan `npm`.\n\n- satu\n- _dua_'))
      .toBe('Ya, lihat halaman harga dan npm.\nsatu\ndua');
    expect(faqAnswerToPlainText('Biaya 5*3 = 15 tetap utuh')).toBe('Biaya 5*3 = 15 tetap utuh');
  });

  it('builds FAQPage JSON-LD with plain-text answers', () => {
    const ld = faqPageJsonLd([{ question: 'Q?', answer: '**A**' }]);
    expect(ld).toMatchObject({ '@type': 'FAQPage', mainEntity: [{ name: 'Q?', acceptedAnswer: { text: 'A' } }] });
  });

  it('sorts by category order, then sort order', () => {
    const rows = [
      { category: 'mentoring' as const, sortOrder: 0 },
      { category: 'umum' as const, sortOrder: 1 },
      { category: 'umum' as const, sortOrder: 0 },
    ];
    expect([...rows].sort(compareFaqs)).toEqual([rows[2], rows[1], rows[0]]);
  });

  it('counts published FAQs per landing, replacing the edited row with its new state', () => {
    const faqs = [
      { id: 'a', status: 'published' as const, landings: ['home' as const] },
      { id: 'b', status: 'draft' as const, landings: ['home' as const] },
      { id: 'c', status: 'published' as const, landings: ['home' as const, 'courses' as const] },
    ];
    const counts = publishedLandingCounts(faqs, 'c', { status: 'published', landings: ['mentoring'] });
    expect(counts.home).toBe(1);
    expect(counts.courses).toBe(0);
    expect(counts.mentoring).toBe(1);
  });
});

describe('FAQ_SNAPSHOT', () => {
  it('is valid seed data in display order with unique slugs', () => {
    for (const f of FAQ_SNAPSHOT) expect(validateFaq({ ...f, status: 'published' }).ok, f.slug).toBe(true);
    expect(new Set(FAQ_SNAPSHOT.map((f) => f.slug)).size).toBe(FAQ_SNAPSHOT.length);
    const categoryIndexes = FAQ_SNAPSHOT.map((f) => FAQ_CATEGORIES.indexOf(f.category));
    expect(categoryIndexes).toEqual([...categoryIndexes].sort((a, b) => a - b));
  });

  it('gives every landing an FAQ section', () => {
    for (const landing of ['home', 'courses', 'qa-simulator', 'portfolio', 'mentoring', 'programs'] as const) {
      expect(faqsForLanding(FAQ_SNAPSHOT, landing).length, landing).toBeGreaterThan(0);
    }
  });
});

describe('product page landings', () => {
  it('accepts product:<id> landings and keeps fixed ones first', async () => {
    const { validateFaqPatch } = await import('./faqValidation');
    const r = validateFaqPatch({ landings: ['product:zeta', 'home', 'product:interview-kit', 'product:zeta'] });
    expect(r).toEqual({ ok: true, patch: { landings: ['home', 'product:interview-kit', 'product:zeta'] } });
    expect(validateFaqPatch({ landings: ['product:Bad Slug'] }).ok).toBe(false);
  });
});

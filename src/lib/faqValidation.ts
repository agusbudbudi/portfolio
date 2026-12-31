// FAQ validation and helpers shared by the admin form, the /api/faqs endpoint
// and the public pages. Keep free of browser-only imports (the API imports it).
import {
  FAQ_CATEGORIES, FAQ_LANDINGS, FAQ_LIMITS, PRODUCT_FAQ_LANDING_RE,
  type FaqCategory, type FaqData, type FaqLanding, type FaqPatch, type FaqStatus, type PublicFaq,
} from '../types/faq.js';

export type FaqValidationResult = { ok: true; faq: FaqData } | { ok: false; errors: string[] };
export type FaqPatchValidationResult = { ok: true; patch: FaqPatch } | { ok: false; errors: string[] };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// An HTML tag or comment: answers are light markdown only, never raw HTML.
const HTML_RE = /<\s*\/?\s*[a-z!][^>]*>/i;

const isCategory = (v: unknown): v is FaqCategory => typeof v === 'string' && (FAQ_CATEGORIES as readonly string[]).includes(v);
const isLanding = (v: unknown): v is FaqLanding =>
  typeof v === 'string' && ((FAQ_LANDINGS as readonly string[]).includes(v) || PRODUCT_FAQ_LANDING_RE.test(v));
const isStatus = (v: unknown): v is FaqStatus => v === 'draft' || v === 'published';

/** "Apakah QA Course gratis?" → "apakah-qa-course-gratis" (max 80 chars, no dangling dash). */
export function faqSlugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, FAQ_LIMITS.slugMax)
    .replace(/-+$/g, '');
}

function validateLandings(value: unknown, errors: string[]): FaqLanding[] {
  if (!Array.isArray(value)) {
    errors.push('Landing harus berupa daftar.');
    return [];
  }
  const bad = value.filter((v) => !isLanding(v));
  if (bad.length) errors.push(`Landing tidak dikenal: ${bad.join(', ')}.`);
  // Dedupe and keep a canonical order (fixed landings first, then product pages A-Z) so stored rows compare cleanly.
  const products = [...new Set(value.filter((v): v is string => typeof v === 'string' && PRODUCT_FAQ_LANDING_RE.test(v)))].sort() as FaqLanding[];
  return [...FAQ_LANDINGS.filter((l) => value.includes(l)), ...products];
}

export function validateFaq(input: unknown): FaqValidationResult {
  const body = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const errors: string[] = [];

  const question = typeof body.question === 'string' ? body.question.trim().replace(/\s+/g, ' ') : '';
  if (question.length < FAQ_LIMITS.questionMin || question.length > FAQ_LIMITS.questionMax) {
    errors.push(`Pertanyaan wajib diisi, ${FAQ_LIMITS.questionMin}–${FAQ_LIMITS.questionMax} karakter.`);
  }

  // Keep the author's line breaks (paragraphs, lists); only trim the ends.
  const answer = typeof body.answer === 'string' ? body.answer.replace(/\r\n?/g, '\n').trim() : '';
  if (answer.length < FAQ_LIMITS.answerMin || answer.length > FAQ_LIMITS.answerMax) {
    errors.push(`Jawaban wajib diisi, ${FAQ_LIMITS.answerMin}–${FAQ_LIMITS.answerMax} karakter.`);
  } else if (HTML_RE.test(answer)) {
    errors.push('Jawaban tidak boleh berisi tag HTML. Pakai markdown: **tebal**, *miring*, [teks](https://link), atau list.');
  }

  if (!isCategory(body.category)) errors.push('Kategori wajib dipilih.');
  if (!isStatus(body.status)) errors.push('Status harus draft atau published.');

  const slug = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : faqSlugify(question);
  if (slug.length < 3 || slug.length > FAQ_LIMITS.slugMax || !SLUG_RE.test(slug)) {
    errors.push('Slug harus 3–80 karakter: huruf kecil, angka, dan tanda hubung.');
  }

  const landings = validateLandings(body.landings ?? [], errors);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    faq: { slug, category: body.category as FaqCategory, question, answer, status: body.status as FaqStatus, landings },
  };
}

export function validateFaqPatch(input: unknown): FaqPatchValidationResult {
  const body = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const errors: string[] = [];
  const patch: FaqPatch = {};
  if ('status' in body) {
    if (isStatus(body.status)) patch.status = body.status;
    else errors.push('Status harus draft atau published.');
  }
  if ('landings' in body) patch.landings = validateLandings(body.landings, errors);
  if (!errors.length && !('status' in patch) && !('landings' in patch)) errors.push('Tidak ada yang diubah.');
  return errors.length ? { ok: false, errors } : { ok: true, patch };
}

/** Category order first (as listed in FAQ_CATEGORIES), then the admin's order inside each category. */
export function compareFaqs(a: { category: FaqCategory; sortOrder: number }, b: { category: FaqCategory; sortOrder: number }): number {
  return FAQ_CATEGORIES.indexOf(a.category) - FAQ_CATEGORIES.indexOf(b.category) || a.sortOrder - b.sortOrder;
}

/** The FAQs a landing shows, in display order (input is already sorted). */
export function faqsForLanding<T extends Pick<PublicFaq, 'landings'>>(faqs: T[], landing: FaqLanding): T[] {
  return faqs.filter((f) => f.landings.includes(landing));
}

/**
 * Light markdown → plain text, for FAQPage JSON-LD and search. Links keep
 * their text, emphasis and code marks drop, list items stay one per line.
 */
export function faqAnswerToPlainText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, '$1$2')
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/**
 * Published FAQs per landing, for the admin's "max 8" warning. `self` is the
 * FAQ being edited as it will be saved; its stored row (`selfId`) is skipped.
 */
export function publishedLandingCounts(
  faqs: { id: string; status: FaqStatus; landings: FaqLanding[] }[],
  selfId: string | null,
  self: { status: FaqStatus; landings: FaqLanding[] } | null,
): Record<string, number> {
  // Fixed landings always present (0); product landings appear once used.
  const counts: Record<string, number> = Object.fromEntries(FAQ_LANDINGS.map((l) => [l, 0]));
  for (const f of faqs) {
    if (f.id === selfId || f.status !== 'published') continue;
    for (const l of f.landings) counts[l] = (counts[l] ?? 0) + 1;
  }
  if (self?.status === 'published') for (const l of self.landings) counts[l] = (counts[l] ?? 0) + 1;
  return counts;
}

/** FAQPage JSON-LD for a list of FAQs (answers as plain text). */
export function faqPageJsonLd(faqs: Pick<PublicFaq, 'question' | 'answer'>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: faqAnswerToPlainText(f.answer) },
    })),
  };
}

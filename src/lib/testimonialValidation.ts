// Rules for a testimonial, shared by the form and POST /api/testimonials.
import { validateAccountName } from './accountName.js';
import { TESTIMONIAL_LIMITS, type TestimonialStatus } from '../types/testimonial.js';

export type TestimonialField = 'rating' | 'text' | 'role' | 'name';
export type TestimonialErrors = Partial<Record<TestimonialField, string>>;

export interface CleanTestimonial {
  rating: number;
  text: string;
  role: string | null;
  /** null when sent from an account (the server uses the account's name). */
  name: string | null;
  consent: boolean;
  source: string | null;
}

export type TestimonialResult =
  | { ok: true; value: CleanTestimonial }
  | { ok: false; errors: TestimonialErrors };

// Control characters (except newline) plus zero-width / bidi formatting marks.
// eslint-disable-next-line no-control-regex
const INVISIBLE = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Drops invisible characters, trims, and keeps at most one blank line in a row. */
export function cleanTestimonialText(input: string): string {
  return input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(INVISIBLE, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** utm_source as a short slug; anything else is dropped, not rejected. */
export function cleanSource(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const source = input.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_.-]{0,39}$/.test(source) ? source : null;
}

export function validateTestimonial(body: Record<string, unknown>, opts: { guest: boolean }): TestimonialResult {
  const errors: TestimonialErrors = {};

  const rating = body.rating;
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Pilih rating 1 sampai 5 bintang.';
  }

  const text = typeof body.text === 'string' ? cleanTestimonialText(body.text) : '';
  const length = [...text].length;
  if (length < TESTIMONIAL_LIMITS.textMin) errors.text = `Tulis minimal ${TESTIMONIAL_LIMITS.textMin} karakter.`;
  else if (length > TESTIMONIAL_LIMITS.textMax) errors.text = `Maksimal ${TESTIMONIAL_LIMITS.textMax} karakter.`;

  const role = typeof body.role === 'string' ? cleanTestimonialText(body.role).replace(/\s+/g, ' ') : '';
  if ([...role].length > TESTIMONIAL_LIMITS.roleMax) errors.role = `Maksimal ${TESTIMONIAL_LIMITS.roleMax} karakter.`;

  let name: string | null = null;
  if (opts.guest) {
    const result = validateAccountName(body.name);
    if (result.ok) name = result.name;
    else errors.name = result.error;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { rating: rating as number, text, role: role || null, name, consent: body.consent === true, source: cleanSource(body.source) },
  };
}

export function isTestimonialStatus(value: unknown): value is TestimonialStatus {
  return value === 'pending' || value === 'approved' || value === 'hidden';
}

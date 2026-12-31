import type { TestimonialErrors } from '../../lib/testimonialValidation';
import type { PublicTestimonial, TestimonialInput } from '../../types/testimonial';

export type SubmitResult =
  | { ok: true }
  | { ok: false; reason: 'session' }
  | { ok: false; reason: 'fields'; fields: TestimonialErrors }
  | { ok: false; reason: 'error'; message: string };

const LIMIT_MESSAGES: Record<string, string> = {
  hour: 'Terlalu banyak kiriman dari sini. Coba lagi sekitar satu jam lagi.',
  day: 'Batas kiriman hari ini dari jaringanmu sudah tercapai. Coba lagi besok, atau masuk dengan akunmu untuk mengirim sekarang.',
  busy: 'Sedang banyak testimoni masuk. Coba lagi sekitar satu jam lagi, atau masuk dengan akunmu untuk mengirim sekarang.',
};

/** `trap` is the bot trap: a hidden field people never fill in. */
export async function submitTestimonial(input: TestimonialInput & { trap: string }, token: string | null): Promise<SubmitResult> {
  try {
    const res = await fetch('/api/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(input),
    });
    if (res.ok) return { ok: true };
    if (res.status === 401) return { ok: false, reason: 'session' };
    const body = await res.json().catch(() => null);
    if (res.status === 429) return { ok: false, reason: 'error', message: LIMIT_MESSAGES[body?.limit] ?? LIMIT_MESSAGES.hour };
    if (res.status === 400 && body?.fields) return { ok: false, reason: 'fields', fields: body.fields };
    return { ok: false, reason: 'error', message: 'Testimoni belum terkirim karena gangguan di server. Coba lagi sebentar lagi.' };
  } catch {
    return { ok: false, reason: 'error', message: 'Testimoni belum terkirim. Cek koneksi internetmu, lalu coba lagi.' };
  }
}

/** Approved testimonials the admin switched on for landing pages. Empty on any error: the section then hides. */
export async function fetchLandingTestimonials(): Promise<PublicTestimonial[]> {
  try {
    const res = await fetch('/api/testimonials');
    if (!res.ok) return [];
    const body = (await res.json()) as { testimonials?: PublicTestimonial[] };
    return Array.isArray(body.testimonials) ? body.testimonials : [];
  } catch {
    return [];
  }
}

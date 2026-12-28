// Testimonial storage (table `testimonials`, created in turso.ts). Kept apart
// from feedback_responses: those need an account and belong to a course
// checkpoint, while these can come from guests and are reviewed by an admin.
import type { Row } from '@libsql/client';
import type { CleanTestimonial } from '../../src/lib/testimonialValidation.js';
import type { PublicTestimonial, Testimonial, TestimonialPatch, TestimonialStatus } from '../../src/types/testimonial.js';
import { getClient, migrate } from './turso.js';

export type PatchResult =
  | { ok: true; value: Testimonial }
  | { ok: false; reason: 'not_found' | 'no_consent' | 'not_approved' }
  | { ok: false; reason: 'conflict'; current: Testimonial };

// The photo is read from the account, not copied, so it stays current.
const SELECT = 'SELECT t.*, u.avatar_url FROM testimonials t LEFT JOIN users u ON u.id = t.user_id';

function rowToTestimonial(row: Row): Testimonial {
  return {
    id: row.id as string,
    userId: (row.user_id as string | null) ?? null,
    name: row.name as string,
    email: (row.email as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    role: (row.role as string | null) ?? null,
    rating: Number(row.rating),
    text: row.text as string,
    consent: Number(row.consent) === 1,
    status: row.status as TestimonialStatus,
    showOnLanding: Number(row.show_on_landing) === 1,
    source: (row.source as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Bumps past the previous value so two writes in the same millisecond still differ. */
function nextTimestamp(previous?: string): string {
  const now = new Date().toISOString();
  return previous && now <= previous ? new Date(Date.parse(previous) + 1).toISOString() : now;
}

/**
 * Guests always add a row. An account has one testimonial: sending again
 * replaces it, puts it back to pending and takes it off the landing page, so an
 * approved one can't be swapped for text nobody reviewed.
 */
export async function saveTestimonial(
  data: CleanTestimonial, author: { userId: string | null; name: string; email: string | null },
): Promise<void> {
  await migrate();
  const db = getClient();
  let previous: string | undefined;
  if (author.userId) {
    const existing = await db.execute({ sql: 'SELECT updated_at FROM testimonials WHERE user_id = ?', args: [author.userId] });
    previous = existing.rows[0]?.updated_at as string | undefined;
  }
  const now = nextTimestamp(previous);
  await db.execute({
    sql: `INSERT INTO testimonials (id, user_id, name, email, role, rating, text, consent, status, source, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET
            name = excluded.name, email = excluded.email, role = excluded.role, rating = excluded.rating,
            text = excluded.text, consent = excluded.consent, status = 'pending', show_on_landing = 0,
            source = excluded.source, created_at = excluded.created_at,
            updated_at = excluded.updated_at`,
    args: [
      crypto.randomUUID(), author.userId, author.name, author.email, data.role, data.rating, data.text,
      data.consent ? 1 : 0, data.source, now, now,
    ],
  });
}

export async function listTestimonials(): Promise<Testimonial[]> {
  await migrate();
  const result = await getClient().execute(`${SELECT} ORDER BY t.created_at DESC`);
  return result.rows.map(rowToTestimonial);
}

/** Picked by an admin for the landing page, newest first. */
export async function listLandingTestimonials(): Promise<PublicTestimonial[]> {
  await migrate();
  const result = await getClient().execute(
    `${SELECT} WHERE t.show_on_landing = 1 AND t.status = 'approved' AND t.consent = 1 ORDER BY t.created_at DESC`,
  );
  return result.rows.map(rowToTestimonial).map(({ name, avatarUrl, role, rating, text }) => ({ name, avatarUrl, role, rating, text }));
}

async function readTestimonial(id: string): Promise<Testimonial | null> {
  const result = await getClient().execute({ sql: `${SELECT} WHERE t.id = ?`, args: [id] });
  return result.rows[0] ? rowToTestimonial(result.rows[0]) : null;
}

/**
 * `expectedUpdatedAt` = the version the admin read; a resubmission in between is
 * a conflict. Leaving approved always switches the landing page off too.
 */
export async function patchTestimonial(id: string, patch: TestimonialPatch, expectedUpdatedAt: string): Promise<PatchResult> {
  await migrate();
  const current = await readTestimonial(id);
  if (!current) return { ok: false, reason: 'not_found' };
  if (current.updatedAt !== expectedUpdatedAt) return { ok: false, reason: 'conflict', current };
  const status = patch.status ?? current.status;
  if (status === 'approved' && !current.consent) return { ok: false, reason: 'no_consent' };
  if (patch.showOnLanding && status !== 'approved') return { ok: false, reason: 'not_approved' };
  const showOnLanding = status === 'approved' && (patch.showOnLanding ?? current.showOnLanding);
  const updatedAt = nextTimestamp(current.updatedAt);
  const result = await getClient().execute({
    sql: 'UPDATE testimonials SET status = ?, show_on_landing = ?, updated_at = ? WHERE id = ? AND updated_at = ?',
    args: [status, showOnLanding ? 1 : 0, updatedAt, id, expectedUpdatedAt],
  });
  if (result.rowsAffected === 0) {
    const latest = await readTestimonial(id);
    return latest ? { ok: false, reason: 'conflict', current: latest } : { ok: false, reason: 'not_found' };
  }
  return { ok: true, value: { ...current, status, showOnLanding, updatedAt } };
}

/** Same version check as patchTestimonial: never deletes a text the admin hasn't seen. */
export async function deleteTestimonial(id: string, expectedUpdatedAt: string): Promise<'deleted' | 'not_found' | 'conflict'> {
  await migrate();
  const result = await getClient().execute({ sql: 'DELETE FROM testimonials WHERE id = ? AND updated_at = ?', args: [id, expectedUpdatedAt] });
  if (result.rowsAffected > 0) return 'deleted';
  return (await readTestimonial(id)) ? 'conflict' : 'not_found';
}

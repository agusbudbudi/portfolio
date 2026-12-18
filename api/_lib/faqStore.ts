// FAQ storage (table `faqs`, created in turso.ts). One row per FAQ; edits use
// compare-and-swap on updated_at like the other admin stores. `landings` is a
// JSON array of FaqLanding ids; `sort_order` orders FAQs inside a category.
import type { Row } from '@libsql/client';
import type { Faq, FaqCategory, FaqData, FaqPatch, PublicFaq } from '../../src/types/faq.js';
import { compareFaqs } from '../../src/lib/faqValidation.js';
import { getClient, migrate } from './turso.js';

export type FaqWriteResult =
  | { ok: true; value: Faq }
  | { ok: false; reason: 'conflict'; current: Faq | null }
  | { ok: false; reason: 'not_found' }
  | { ok: false; reason: 'duplicate'; message: string };

const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12);

function rowToFaq(row: Row): Faq {
  let landings: Faq['landings'] = [];
  try {
    const parsed = JSON.parse((row.landings as string) || '[]');
    if (Array.isArray(parsed)) landings = parsed;
  } catch {
    landings = [];
  }
  return {
    id: row.id as string,
    slug: row.slug as string,
    category: row.category as FaqCategory,
    question: row.question as string,
    answer: row.answer as string,
    status: row.status as Faq['status'],
    landings,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Bumps past the previous value so two saves in the same millisecond still differ. */
function nextTimestamp(previous?: string): string {
  const now = new Date();
  if (previous && now.toISOString() <= previous) return new Date(Date.parse(previous) + 1).toISOString();
  return now.toISOString();
}

export async function listFaqs(): Promise<Faq[]> {
  await migrate();
  const result = await getClient().execute('SELECT * FROM faqs');
  return result.rows.map(rowToFaq).sort(compareFaqs);
}

export async function listPublishedFaqs(): Promise<PublicFaq[]> {
  await migrate();
  const result = await getClient().execute("SELECT * FROM faqs WHERE status = 'published'");
  return result.rows
    .map(rowToFaq)
    .sort(compareFaqs)
    .map(({ slug, category, question, answer, landings }) => ({ slug, category, question, answer, landings }));
}

export async function readFaq(id: string): Promise<Faq | null> {
  await migrate();
  const result = await getClient().execute({ sql: 'SELECT * FROM faqs WHERE id = ?', args: [id] });
  return result.rows[0] ? rowToFaq(result.rows[0]) : null;
}

/** Slug is unique everywhere; a question is unique within its category (case-insensitive). */
async function duplicateMessage(data: FaqData, excludeId: string | null): Promise<string | null> {
  const result = await getClient().execute({
    sql: `SELECT slug, category, question FROM faqs
          WHERE id != ? AND (slug = ? OR (category = ? AND lower(question) = lower(?)))`,
    args: [excludeId ?? '', data.slug, data.category, data.question],
  });
  const hit = result.rows[0];
  if (!hit) return null;
  return hit.slug === data.slug
    ? `Slug "${data.slug}" sudah dipakai FAQ lain.`
    : 'Pertanyaan yang sama sudah ada di kategori ini.';
}

async function nextSortOrder(category: FaqCategory): Promise<number> {
  const result = await getClient().execute({
    sql: 'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM faqs WHERE category = ?',
    args: [category],
  });
  return Number(result.rows[0]?.next ?? 0);
}

export async function createFaq(data: FaqData, sortOrder?: number): Promise<FaqWriteResult> {
  await migrate();
  const dup = await duplicateMessage(data, null);
  if (dup) return { ok: false, reason: 'duplicate', message: dup };
  const now = nextTimestamp();
  const faq: Faq = {
    ...data,
    id: newId(),
    sortOrder: sortOrder ?? (await nextSortOrder(data.category)),
    createdAt: now,
    updatedAt: now,
  };
  await getClient().execute({
    sql: `INSERT INTO faqs (id, slug, category, question, answer, status, landings, sort_order, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [faq.id, faq.slug, faq.category, faq.question, faq.answer, faq.status, JSON.stringify(faq.landings), faq.sortOrder, now, now],
  });
  return { ok: true, value: faq };
}

async function casFailure(id: string): Promise<FaqWriteResult> {
  const current = await readFaq(id);
  return current ? { ok: false, reason: 'conflict', current } : { ok: false, reason: 'not_found' };
}

/** Full replace. Moving to another category puts the FAQ last there. */
export async function updateFaq(id: string, data: FaqData, expectedUpdatedAt: string): Promise<FaqWriteResult> {
  await migrate();
  const existing = await readFaq(id);
  if (!existing) return { ok: false, reason: 'not_found' };
  if (existing.updatedAt !== expectedUpdatedAt) return { ok: false, reason: 'conflict', current: existing };
  const dup = await duplicateMessage(data, id);
  if (dup) return { ok: false, reason: 'duplicate', message: dup };

  const sortOrder = data.category === existing.category ? existing.sortOrder : await nextSortOrder(data.category);
  const updatedAt = nextTimestamp(existing.updatedAt);
  const result = await getClient().execute({
    sql: `UPDATE faqs SET slug = ?, category = ?, question = ?, answer = ?, status = ?, landings = ?, sort_order = ?, updated_at = ?
          WHERE id = ? AND updated_at = ?`,
    args: [data.slug, data.category, data.question, data.answer, data.status, JSON.stringify(data.landings), sortOrder, updatedAt, id, expectedUpdatedAt],
  });
  if (result.rowsAffected === 0) return casFailure(id);
  return { ok: true, value: { ...existing, ...data, sortOrder, updatedAt } };
}

/** Status / landings toggles from the admin list. */
export async function patchFaq(id: string, patch: FaqPatch, expectedUpdatedAt: string): Promise<FaqWriteResult> {
  await migrate();
  const existing = await readFaq(id);
  if (!existing) return { ok: false, reason: 'not_found' };
  if (existing.updatedAt !== expectedUpdatedAt) return { ok: false, reason: 'conflict', current: existing };
  const next: Faq = { ...existing, ...patch, updatedAt: nextTimestamp(existing.updatedAt) };
  const result = await getClient().execute({
    sql: 'UPDATE faqs SET status = ?, landings = ?, updated_at = ? WHERE id = ? AND updated_at = ?',
    args: [next.status, JSON.stringify(next.landings), next.updatedAt, id, expectedUpdatedAt],
  });
  if (result.rowsAffected === 0) return casFailure(id);
  return { ok: true, value: next };
}

/**
 * Sets the order of one category to `ids` (every FAQ of that category, each
 * once). Returns false when the list doesn't match the category's FAQs, i.e.
 * the admin's list is stale.
 */
export async function reorderFaqs(category: FaqCategory, ids: string[]): Promise<boolean> {
  await migrate();
  const db = getClient();
  const current = await db.execute({ sql: 'SELECT id FROM faqs WHERE category = ?', args: [category] });
  const existing = new Set(current.rows.map((r) => r.id as string));
  if (existing.size !== ids.length || new Set(ids).size !== ids.length || ids.some((id) => !existing.has(id))) return false;
  // sort_order is not part of the CAS version: reordering never blocks an open edit form.
  await db.batch(
    ids.map((id, index) => ({ sql: 'UPDATE faqs SET sort_order = ? WHERE id = ?', args: [index, id] })),
    'write',
  );
  return true;
}

export async function deleteFaq(id: string): Promise<boolean> {
  await migrate();
  const result = await getClient().execute({ sql: 'DELETE FROM faqs WHERE id = ?', args: [id] });
  return result.rowsAffected > 0;
}

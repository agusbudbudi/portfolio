import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient, type Client } from '@libsql/client';
import type { FaqData } from '../../src/types/faq';

// The store against a real in-memory SQLite, with the same `faqs` DDL as turso.ts.
let db: Client;
vi.mock('./turso.js', () => ({
  getClient: () => db,
  migrate: async () => {},
}));

const { createFaq, deleteFaq, listFaqs, listPublishedFaqs, patchFaq, reorderFaqs, updateFaq } = await import('./faqStore');

const base: FaqData = { slug: 'gratis', category: 'umum', question: 'Apakah gratis?', answer: 'Ya, gratis.', status: 'published', landings: ['home'] };

beforeEach(async () => {
  db = createClient({ url: ':memory:' });
  await db.execute(`CREATE TABLE faqs (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft', landings TEXT NOT NULL DEFAULT '[]', sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);
});

async function create(data: Partial<FaqData> = {}) {
  const result = await createFaq({ ...base, ...data });
  if (!result.ok) throw new Error(result.reason);
  return result.value;
}

describe('faqStore', () => {
  it('appends to the end of a category and lists in display order', async () => {
    await create({ slug: 'm1', category: 'mentoring', question: 'Mentoring?' });
    const a = await create({ slug: 'a', question: 'A?' });
    const b = await create({ slug: 'b', question: 'B?' });
    expect([a.sortOrder, b.sortOrder]).toEqual([0, 1]);
    expect((await listFaqs()).map((f) => f.slug)).toEqual(['a', 'b', 'm1']);
  });

  it('rejects a duplicate slug or the same question in one category', async () => {
    await create();
    expect(await createFaq({ ...base, question: 'Lain?' })).toMatchObject({ ok: false, reason: 'duplicate' });
    expect(await createFaq({ ...base, slug: 'lain', question: 'apakah GRATIS?' })).toMatchObject({ ok: false, reason: 'duplicate' });
    expect((await createFaq({ ...base, slug: 'lain', category: 'mentoring' })).ok).toBe(true);
  });

  it('only lists published FAQs publicly, without admin fields', async () => {
    await create();
    await create({ slug: 'draft', question: 'Draft?', status: 'draft' });
    expect(await listPublishedFaqs()).toEqual([
      { slug: 'gratis', category: 'umum', question: 'Apakah gratis?', answer: 'Ya, gratis.', landings: ['home'] },
    ]);
  });

  it('updates with compare-and-swap and moves a category change to the end', async () => {
    const faq = await create();
    await create({ slug: 'm1', category: 'mentoring', question: 'M?' });
    const stale = await updateFaq(faq.id, { ...base, answer: 'Baru.' }, 'old-version');
    expect(stale).toMatchObject({ ok: false, reason: 'conflict' });

    const moved = await updateFaq(faq.id, { ...base, category: 'mentoring' }, faq.updatedAt);
    expect(moved.ok && moved.value.sortOrder).toBe(1);
    expect(moved.ok && moved.value.updatedAt > faq.updatedAt).toBe(true);
    expect(await updateFaq('missing', base, 'x')).toEqual({ ok: false, reason: 'not_found' });
  });

  it('patches status and landings', async () => {
    const faq = await create();
    const patched = await patchFaq(faq.id, { status: 'draft', landings: ['home', 'programs'] }, faq.updatedAt);
    expect(patched.ok && patched.value).toMatchObject({ status: 'draft', landings: ['home', 'programs'], answer: base.answer });
    expect(await patchFaq(faq.id, { status: 'published' }, faq.updatedAt)).toMatchObject({ ok: false, reason: 'conflict' });
  });

  it('reorders a category only with its complete id list', async () => {
    const a = await create({ slug: 'a', question: 'A?' });
    const b = await create({ slug: 'b', question: 'B?' });
    expect(await reorderFaqs('umum', [a.id])).toBe(false);
    expect(await reorderFaqs('umum', [a.id, a.id])).toBe(false);
    expect(await reorderFaqs('umum', [b.id, a.id])).toBe(true);
    expect((await listFaqs()).map((f) => f.slug)).toEqual(['b', 'a']);
  });

  it('deletes', async () => {
    const faq = await create();
    expect(await deleteFaq(faq.id)).toBe(true);
    expect(await listFaqs()).toEqual([]);
  });
});

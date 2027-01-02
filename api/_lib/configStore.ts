// Read/write the mentoring config resources in Turso (libSQL) — topics,
// tools, and booking-rules are stored as independent JSON documents in
// `config_documents` (each edited as a whole-array/object replace by the
// admin UI). Mentors and bookings each moved to their own per-row table (see
// mentorStore.ts, bookingStore.ts) since self-edits/self-serve creation need
// row-level concurrency, not whole-document CAS.
import type { BookingRulesDocument, MentoringConfig, TopicConfig, TopicsDocument } from '../../src/types/mentoring';
import type { SkillConfig, SkillsDocument, ToolConfig, ToolsDocument } from '../../src/types/portfolio';
import type { QaLibraryCategoriesDocument, QaLibraryCategory } from '../../src/types/qaLibrary';
import type { AnnouncementBanner, AnnouncementBannerDocument } from '../../src/types/announcementBanner';
import { DEFAULT_BANNER } from '../../src/lib/announcementBanner.js';
import type { PopupBanner, PopupBannerDocument } from '../../src/types/popupBanner';
import { DEFAULT_POPUP } from '../../src/lib/popupBanner.js';
// Bundled into the function at build time — the pre-seed fallback and the
// permanent degradation path if a resource hasn't been written to Turso yet.
import staticConfig from '../../public/mentoring/config/qa-mentoring-config.json' with { type: 'json' };
import { getClient, migrate } from './turso.js';

const staticSeed = staticConfig as unknown as MentoringConfig;

export type WriteResult<T> = { ok: true; doc: T } | { ok: false; current: T };

interface DocRow<T> {
  data: T;
  updatedAt?: string;
}

async function readDocument<T>(key: string): Promise<DocRow<T> | null> {
  await migrate();
  const db = getClient();
  const result = await db.execute({ sql: 'SELECT data, updated_at FROM config_documents WHERE key = ?', args: [key] });
  const row = result.rows[0];
  if (!row) return null;
  return { data: JSON.parse(row.data as string) as T, updatedAt: (row.updated_at as string | null) ?? undefined };
}

// Atomic compare-and-swap: the WHERE clause on the conflict's DO UPDATE only
// applies the write if the stored updated_at still matches what the caller
// last read (or if no row exists yet, in which case it's a plain insert).
// `IS ?` (not `= ?`) so `expectedUpdatedAt === undefined` correctly matches
// SQL NULL. Closes the read-then-write race the old Blob store had.
async function casWriteDocument(
  key: string,
  data: unknown,
  expectedUpdatedAt: string | undefined
): Promise<{ ok: true; updatedAt: string } | { ok: false }> {
  await migrate();
  const db = getClient();
  const updatedAt = new Date().toISOString();
  const result = await db.execute({
    sql: `INSERT INTO config_documents (key, data, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
          WHERE config_documents.updated_at IS ?`,
    args: [key, JSON.stringify(data), updatedAt, expectedUpdatedAt ?? null],
  });
  if (result.rowsAffected === 0) return { ok: false };
  return { ok: true, updatedAt };
}

export async function readTopics(): Promise<TopicsDocument> {
  const doc = await readDocument<TopicConfig[]>('topics');
  if (doc) return { topics: doc.data, updatedAt: doc.updatedAt };
  return { topics: staticSeed.topics };
}

export async function writeTopics(
  doc: Pick<TopicsDocument, 'topics'>,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<TopicsDocument>> {
  const result = await casWriteDocument('topics', doc.topics, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readTopics() };
  return { ok: true, doc: { topics: doc.topics, updatedAt: result.updatedAt } };
}

type BookingRulesData = Pick<BookingRulesDocument, 'metadata' | 'availableDays' | 'bookingRules'>;

export async function readBookingRules(): Promise<BookingRulesDocument> {
  const doc = await readDocument<BookingRulesData>('booking-rules');
  if (doc) return { ...doc.data, updatedAt: doc.updatedAt };
  return {
    metadata: staticSeed.metadata,
    availableDays: staticSeed.availableDays,
    bookingRules: staticSeed.bookingRules,
  };
}

export async function writeBookingRules(
  doc: BookingRulesData,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<BookingRulesDocument>> {
  const result = await casWriteDocument('booking-rules', doc, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readBookingRules() };
  return { ok: true, doc: { ...doc, updatedAt: result.updatedAt } };
}

// Tools is a small shared lookup (mentee portfolio projects reference it by
// id), same document-per-key shape as topics/mentors. No static seed — new
// resource, starts empty until the admin adds tools.
export async function readTools(): Promise<ToolsDocument> {
  const doc = await readDocument<ToolConfig[]>('tools');
  if (doc) return { tools: doc.data, updatedAt: doc.updatedAt };
  return { tools: [] };
}

export async function writeTools(
  doc: Pick<ToolsDocument, 'tools'>,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<ToolsDocument>> {
  const result = await casWriteDocument('tools', doc.tools, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readTools() };
  return { ok: true, doc: { tools: doc.tools, updatedAt: result.updatedAt } };
}

// Skills is the same shared-lookup shape as tools (mentee portfolio profiles
// reference it by id via skillEntries), minus the logo field. No static
// seed — starts empty until the admin adds skills.
export async function readSkills(): Promise<SkillsDocument> {
  const doc = await readDocument<SkillConfig[]>('skills');
  if (doc) return { skills: doc.data, updatedAt: doc.updatedAt };
  return { skills: [] };
}

export async function writeSkills(
  doc: Pick<SkillsDocument, 'skills'>,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<SkillsDocument>> {
  const result = await casWriteDocument('skills', doc.skills, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readSkills() };
  return { ok: true, doc: { skills: doc.skills, updatedAt: result.updatedAt } };
}

// QA Library categories is a small admin-curated taxonomy, same document-per-key
// shape as topics/tools/skills. No static seed — new resource, starts empty
// until the admin adds categories.
export async function readQaLibraryCategories(): Promise<QaLibraryCategoriesDocument> {
  const doc = await readDocument<QaLibraryCategory[]>('qa-library-categories');
  if (doc) return { categories: doc.data, updatedAt: doc.updatedAt };
  return { categories: [] };
}

export async function writeQaLibraryCategories(
  doc: Pick<QaLibraryCategoriesDocument, 'categories'>,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<QaLibraryCategoriesDocument>> {
  const result = await casWriteDocument('qa-library-categories', doc.categories, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readQaLibraryCategories() };
  return { ok: true, doc: { categories: doc.categories, updatedAt: result.updatedAt } };
}


// Site-wide top banner (src/lib/announcementBanner.ts). One small document,
// replaced whole on save; hidden by default until the admin saves one.
export async function readAnnouncementBanner(): Promise<AnnouncementBannerDocument> {
  const doc = await readDocument<AnnouncementBanner>('announcement-banner');
  if (doc) return { banner: { ...DEFAULT_BANNER, ...doc.data }, updatedAt: doc.updatedAt };
  return { banner: DEFAULT_BANNER };
}

export async function writeAnnouncementBanner(
  banner: AnnouncementBanner,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<AnnouncementBannerDocument>> {
  const result = await casWriteDocument('announcement-banner', banner, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readAnnouncementBanner() };
  return { ok: true, doc: { banner, updatedAt: result.updatedAt } };
}

// First-visit popup banner (src/lib/popupBanner.ts). Same shape of storage as
// the top banner: one document, replaced whole, hidden until the first save.
export async function readPopupBanner(): Promise<PopupBannerDocument> {
  const doc = await readDocument<PopupBanner>('popup-banner');
  if (doc) return { popup: { ...DEFAULT_POPUP, ...doc.data }, updatedAt: doc.updatedAt };
  return { popup: DEFAULT_POPUP };
}

export async function writePopupBanner(
  popup: PopupBanner,
  expectedUpdatedAt: string | undefined
): Promise<WriteResult<PopupBannerDocument>> {
  const result = await casWriteDocument('popup-banner', popup, expectedUpdatedAt);
  if (!result.ok) return { ok: false, current: await readPopupBanner() };
  return { ok: true, doc: { popup, updatedAt: result.updatedAt } };
}

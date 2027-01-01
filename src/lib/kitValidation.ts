// Validates an admin save of a kit (Admin › Produk › Kit), for the API and the
// editor. Also the shared helpers both sides need (ids, sections, access date).
// Keep runtime imports `.js`: the API (Node ESM) loads this file.
import type {
  KitEdit, KitFileItem, KitGuideStep, KitLinkItem, KitQaItem, KitQaLevel, KitSection, KitSectionKind, KitStatus,
} from '../types/kit.js';
import { isProductSlug } from './productValidation.js';
import { SIMULATOR_ID_PATTERN } from './qaSimulatorValidation.js';

export const KIT_LIMITS = {
  title: 100,
  description: 500,
  sections: 30,
  sectionTitle: 100,
  intro: 300,
  items: 200,
  question: 300,
  answer: 6000,
  why: 600,
  label: 120,
  note: 300,
  url: 500,
  stepTitle: 120,
  stepBody: 6000,
  /** Bytes per PDF (the function body limit is 4.5 MB, base64 adds a third). */
  fileBytes: 3 * 1024 * 1024,
} as const;

export const KIT_SECTION_KINDS: readonly KitSectionKind[] = ['qa', 'links', 'files', 'guide', 'worked_project'];
export const KIT_SECTION_LABELS: Record<KitSectionKind, string> = {
  qa: 'Pertanyaan interview',
  links: 'Link template',
  files: 'File PDF',
  guide: 'Panduan langkah demi langkah',
  worked_project: 'Project dikerjakan lengkap',
};
const STATUSES: readonly KitStatus[] = ['draft', 'active', 'archived'];
const LEVELS: readonly KitQaLevel[] = ['junior', 'mid', 'senior'];

/** Item / section ids: short, URL safe. */
export const KIT_ITEM_ID_RE = /^[a-z0-9]{4,24}$/;
export const KIT_ID_RE = /^kit_[a-z0-9]{6,40}$/;

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
/** Random id for a new section or item (client side, before the save). */
export function newKitItemId(length = 10): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
}
export function newKitId(): string {
  return `kit_${newKitItemId(14)}`;
}

/** Route words of /api/kits and /dashboard/kit. */
export const RESERVED_SLUGS: readonly string[] = ['admin', 'mine', 'file', 'new'];

export type KitValidation = { ok: true; value: KitEdit } | { ok: false; errors: string[] };

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});

function req(v: unknown, max: number, field: string, errors: string[]): string {
  const s = text(v);
  if (!s) errors.push(`${field}: wajib diisi.`);
  else if (s.length > max) errors.push(`${field}: maksimal ${max} karakter.`);
  return s;
}
function opt(v: unknown, max: number, field: string, errors: string[]): string | undefined {
  const s = text(v);
  if (!s) return undefined;
  if (s.length > max) errors.push(`${field}: maksimal ${max} karakter.`);
  return s;
}

/** https only; template links point at Google Docs/Sheets and the like. */
export function isSafeKitUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && v.length <= KIT_LIMITS.url;
  } catch {
    return false;
  }
}

/** File covers are public images in our public Blob store (uploaded with /api/upload feature "product"). */
export function isPublicBlobImage(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com') && v.length <= KIT_LIMITS.url;
  } catch {
    return false;
  }
}

/** Kit PDFs live in the private Blob store only. */
export function isPrivateBlobPath(v: string): boolean {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname.endsWith('.private.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function itemId(v: unknown, seen: Set<string>, field: string, errors: string[]): string {
  const id = text(v);
  if (!KIT_ITEM_ID_RE.test(id)) errors.push(`${field}: id tidak valid.`);
  else if (seen.has(id)) errors.push(`${field}: id dobel.`);
  seen.add(id);
  return id;
}

function list(v: unknown, field: string, errors: string[]): unknown[] {
  if (!Array.isArray(v)) { errors.push(`${field}: harus daftar.`); return []; }
  if (v.length > KIT_LIMITS.items) errors.push(`${field}: maksimal ${KIT_LIMITS.items} butir.`);
  return v;
}

function section(raw: unknown, n: number, seen: Set<string>, errors: string[]): KitSection | null {
  const s = obj(raw);
  const where = `Bagian ${n}`;
  const kind = s.kind as KitSectionKind;
  if (!KIT_SECTION_KINDS.includes(kind)) { errors.push(`${where}: jenis tidak dikenal.`); return null; }
  const id = itemId(s.id, seen, where, errors);
  const title = req(s.title, KIT_LIMITS.sectionTitle, `${where}: judul`, errors);
  const intro = opt(s.intro, KIT_LIMITS.intro, `${where}: pengantar`, errors);
  const base = { id, title, ...(intro ? { intro } : {}) };

  if (kind === 'qa') {
    const items: KitQaItem[] = list(s.items, `${where}: pertanyaan`, errors).map((r, i) => {
      const it = obj(r);
      const f = `${where}, pertanyaan ${i + 1}`;
      const why = opt(it.why, KIT_LIMITS.why, `${f}: alasan`, errors);
      const level = LEVELS.includes(it.level as KitQaLevel) ? (it.level as KitQaLevel) : undefined;
      return {
        id: itemId(it.id, seen, f, errors),
        question: req(it.question, KIT_LIMITS.question, `${f}: pertanyaan`, errors),
        answer: req(it.answer, KIT_LIMITS.answer, `${f}: jawaban`, errors),
        ...(why ? { why } : {}),
        ...(level ? { level } : {}),
      };
    });
    return { ...base, kind, items };
  }
  if (kind === 'links') {
    const items: KitLinkItem[] = list(s.items, `${where}: link`, errors).map((r, i) => {
      const it = obj(r);
      const f = `${where}, link ${i + 1}`;
      const url = text(it.url);
      if (!isSafeKitUrl(url)) errors.push(`${f}: URL harus https.`);
      const note = opt(it.note, KIT_LIMITS.note, `${f}: catatan`, errors);
      return { id: itemId(it.id, seen, f, errors), label: req(it.label, KIT_LIMITS.label, `${f}: nama`, errors), url, ...(note ? { note } : {}) };
    });
    return { ...base, kind, items };
  }
  if (kind === 'files') {
    const items: KitFileItem[] = list(s.items, `${where}: file`, errors).map((r, i) => {
      const it = obj(r);
      const f = `${where}, file ${i + 1}`;
      const path = text(it.path);
      if (!isPrivateBlobPath(path)) errors.push(`${f}: upload ulang file PDF-nya.`);
      const size = typeof it.size === 'number' && Number.isFinite(it.size) && it.size > 0 ? Math.round(it.size) : 0;
      const note = opt(it.note, KIT_LIMITS.note, `${f}: catatan`, errors);
      const coverUrl = text(it.coverUrl);
      if (coverUrl && !isPublicBlobImage(coverUrl)) errors.push(`${f}: upload ulang gambar cover-nya.`);
      return {
        id: itemId(it.id, seen, f, errors), label: req(it.label, KIT_LIMITS.label, `${f}: nama`, errors), path, size,
        ...(note ? { note } : {}), ...(coverUrl ? { coverUrl } : {}),
      };
    });
    return { ...base, kind, items };
  }
  if (kind === 'guide') {
    const steps: KitGuideStep[] = list(s.steps, `${where}: langkah`, errors).map((r, i) => {
      const it = obj(r);
      const f = `${where}, langkah ${i + 1}`;
      return {
        id: itemId(it.id, seen, f, errors),
        title: req(it.title, KIT_LIMITS.stepTitle, `${f}: judul`, errors),
        body: req(it.body, KIT_LIMITS.stepBody, `${f}: isi`, errors),
      };
    });
    return { ...base, kind, steps };
  }
  const projectId = text(s.projectId);
  if (!SIMULATOR_ID_PATTERN.test(projectId) || projectId === 'index') errors.push(`${where}: pilih project QA Simulator.`);
  return { ...base, kind: 'worked_project', projectId };
}

export function validateKitEdit(input: unknown): KitValidation {
  const b = obj(input);
  const errors: string[] = [];
  const slug = text(b.slug);
  if (!isProductSlug(slug)) errors.push('Slug: huruf kecil, angka dan tanda minus, 2-60 karakter.');
  else if (RESERVED_SLUGS.includes(slug)) errors.push('Slug ini dipakai sistem, pilih yang lain.');
  const title = req(b.title, KIT_LIMITS.title, 'Judul', errors);
  const description = opt(b.description, KIT_LIMITS.description, 'Deskripsi', errors) ?? '';
  const status = STATUSES.includes(b.status as KitStatus) ? (b.status as KitStatus) : null;
  if (!status) errors.push('Status tidak dikenal.');
  const rawSections = Array.isArray(b.sections) ? b.sections : [];
  if (!Array.isArray(b.sections)) errors.push('Bagian: harus daftar.');
  if (rawSections.length > KIT_LIMITS.sections) errors.push(`Maksimal ${KIT_LIMITS.sections} bagian.`);
  const seen = new Set<string>();
  const sections = rawSections.map((s, i) => section(s, i + 1, seen, errors)).filter((s): s is KitSection => s !== null);
  if (status === 'active' && sections.length === 0) errors.push('Kit aktif butuh minimal satu bagian.');
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { slug, title, description, status: status!, sections } };
}

/** "12 pertanyaan", "3 phase": the count shown next to a section. */
export const KIT_COUNT_UNITS: Record<KitSectionKind, string> = {
  qa: 'pertanyaan', links: 'link', files: 'file', guide: 'langkah', worked_project: 'tugas',
};

/** Items (or steps) in a section; a worked project counts as 1 here, the API fills phases. */
export function kitSectionCount(s: KitSection): number {
  if (s.kind === 'guide') return s.steps.length;
  if (s.kind === 'worked_project') return 1;
  return s.items.length;
}

/** "2027-02-01" opens at 00:00 WIB (17:00 UTC the day before). */
export function kitOpensAt(deliveryDate: string): number {
  return Date.parse(`${deliveryDate}T00:00:00+07:00`);
}

/** null = open now; else the YYYY-MM-DD a pre-order kit opens. */
export function kitAvailableFrom(deliveryDate: string | null, nowMs = Date.now()): string | null {
  if (!deliveryDate || !/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) return null;
  return nowMs >= kitOpensAt(deliveryDate) ? null : deliveryDate;
}

/** "1234567" → "1,2 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Pure certificate rules shared by the API (issue + verify) and the UI.
// Runtime imports carry `.js` so the Vercel functions (Node ESM) can load them.
import type { CertificateKind, CertificateSnapshot } from '../types/certificate';
import type { QaCourseDetail } from '../types/qaCourse';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator';
import { isPortfolioReady } from '../features/qa-simulator/lib/progress.js';
import { buildLessons, courseCompletion } from '../features/qa-course/lib/courseOutline.js';

/** Crockford base32 (no I, L, O, U): readable aloud and over a phone screen. */
export const CERTIFICATE_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CERTIFICATE_CODE_LENGTH = 6;
export const CERTIFICATE_CODE_PATTERN = /^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{6}$/;

/** A recipient may correct their name this many times after issue. */
export const CERTIFICATE_NAME_CHANGES_MAX = 3;
export const RECIPIENT_NAME_MIN = 2;
export const RECIPIENT_NAME_MAX = 60;

export const CERTIFICATE_KINDS: readonly CertificateKind[] = ['simulator', 'course'];

export function isCertificateKind(value: unknown): value is CertificateKind {
  return typeof value === 'string' && (CERTIFICATE_KINDS as readonly string[]).includes(value);
}

/** A fresh random code, from any source of random bytes (Web Crypto in both runtimes). */
export function newCertificateCode(randomBytes: (n: number) => Uint8Array = defaultRandomBytes): string {
  // 32 symbols divide 256 evenly, so `b % 32` has no modulo bias.
  return Array.from(randomBytes(CERTIFICATE_CODE_LENGTH), (b) => CERTIFICATE_CODE_ALPHABET[b % 32]).join('');
}

function defaultRandomBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return bytes;
}

/**
 * A typed or pasted code, made canonical: upper case, look-alikes mapped the
 * Crockford way (O→0, I/L→1), separators dropped. Accepts the full credential
 * ID too ("MQA-SIM-7K2P9X"). Returns null when it can't be a code.
 */
export function normalizeCertificateCode(input: string): string | null {
  let s = input.trim().toUpperCase();
  const credential = /^MQA-(SIM|CRS)-(.+)$/.exec(s);
  if (credential) s = credential[2];
  s = s.replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return CERTIFICATE_CODE_PATTERN.test(s) ? s : null;
}

/** The ID printed on the certificate and sent to LinkedIn as certId. */
export function credentialId(kind: CertificateKind, code: string): string {
  return `MQA-${kind === 'simulator' ? 'SIM' : 'CRS'}-${code}`;
}

export const certificatePath = (code: string) => `/c/${code}`;

/**
 * Version of the certificate design (api/_lib/certificateRender.ts). Rendered
 * files are cached as immutable (browser 1 day, CDN 1 year), so BUMP THIS on
 * every visual change to the template: otherwise certificates issued earlier
 * keep serving the old design from cache.
 *   1: first release · 2: official Mentor.QA logo in header and seal
 */
export const CERTIFICATE_TEMPLATE_VERSION = 2;

/**
 * Cache-busting version for a certificate's rendered files: the template
 * version plus the row's updated_at, so a design change or a rename/revoke
 * both produce new URLs and files can be cached as immutable.
 */
export function certificateVersion(updatedAt: string): string {
  const ms = Date.parse(updatedAt);
  return `${CERTIFICATE_TEMPLATE_VERSION}-${Number.isFinite(ms) ? ms.toString(36) : '0'}`;
}

export type CertificateFile = 'og.png' | 'certificate.png' | 'certificate.pdf';

/** Rendered file URL (vercel.json rewrites /c/:code/<file> to the render function). */
export function certificateFileUrl(code: string, file: CertificateFile, updatedAt: string, opts: { download?: boolean } = {}): string {
  const params = new URLSearchParams({ v: certificateVersion(updatedAt) });
  if (opts.download) params.set('download', '1');
  return `/c/${code}/${file}?${params.toString()}`;
}

export type NameResult = { ok: true; name: string } | { ok: false; error: string };

/**
 * Latin letters (accents included), spaces, and . ' - between them. Latin
 * only because the certificate fonts (Inter, bundled for the renderer) have no
 * glyphs for other scripts: such a name would print blank.
 */
const NAME_PATTERN = /^[\p{Script=Latin}\p{M}]+(?:[ .'’-]+[\p{Script=Latin}\p{M}]+)*\.?$/u;

export function validateRecipientName(input: unknown): NameResult {
  if (typeof input !== 'string') return { ok: false, error: 'Nama wajib diisi.' };
  const name = input.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (name.length < RECIPIENT_NAME_MIN) return { ok: false, error: `Nama minimal ${RECIPIENT_NAME_MIN} karakter.` };
  if (name.length > RECIPIENT_NAME_MAX) return { ok: false, error: `Nama maksimal ${RECIPIENT_NAME_MAX} karakter.` };
  if (!NAME_PATTERN.test(name)) return { ok: false, error: 'Nama hanya boleh berisi huruf Latin, spasi, titik, apostrof, dan tanda hubung.' };
  return { ok: true, name };
}

/**
 * Default name from the Google account. Falls back to a placeholder the
 * learner is asked to fix when the account name isn't a valid name (e.g. an
 * email handle or emoji).
 */
export function defaultRecipientName(accountName: string | null | undefined): string {
  const result = validateRecipientName(accountName ?? '');
  return result.ok ? result.name : 'QA Engineer';
}

// ---- Eligibility (same rules the learner sees in the app) ----

/** Simulator: every phase the portfolio has to cover is complete. */
export function simulatorEligible(project: SimulatorProject, progress: ProjectProgress | null | undefined): boolean {
  return Boolean(progress) && isPortfolioReady(project, progress as ProjectProgress);
}

export interface CourseEligibilityInput {
  course: QaCourseDetail;
  /** Every project the course's missions use, loaded. */
  projects: Record<string, SimulatorProject>;
  simulatorProgress: Record<string, ProjectProgress>;
  completedArticleIds: string[];
}

/**
 * Course: every available article marked done and every mission phase
 * submitted. A mission whose project couldn't be loaded never counts as done,
 * so a missing project blocks the certificate instead of waving it through.
 */
export function courseEligible(input: CourseEligibilityInput): boolean {
  const lessons = buildLessons({
    course: input.course,
    projects: input.projects,
    simulatorProgress: input.simulatorProgress,
    completedArticleIds: new Set(input.completedArticleIds),
    loggedIn: true,
  });
  const missingProject = lessons.some((l) => l.item.kind === 'mission' && !input.projects[l.item.projectId]);
  return !missingProject && courseCompletion(lessons).allDone;
}

/** Projects a course's missions practice on, in course order. */
export function courseProjectIds(course: Pick<QaCourseDetail, 'modules'>): string[] {
  const ids: string[] = [];
  for (const mod of course.modules) {
    for (const item of mod.items) {
      if (item.kind === 'mission' && !ids.includes(item.projectId)) ids.push(item.projectId);
    }
  }
  return ids;
}

// ---- Snapshots ----

export function simulatorSnapshot(project: SimulatorProject): CertificateSnapshot {
  // Project titles read "<Product or release>: <feature>"; the product is the
  // headline already, so the subtitle keeps only the feature part.
  const colon = project.title.indexOf(':');
  const subtitle = colon >= 0 ? project.title.slice(colon + 1).trim() : project.title;
  return {
    title: project.product,
    subtitle,
    items: project.phases.map((p) => p.title),
    assignmentCount: project.phases.reduce((sum, p) => sum + p.assignments.length, 0),
    estimatedHours: project.estimatedHours,
    projectId: project.id,
  };
}

export function courseSnapshot(course: QaCourseDetail, projects: Record<string, SimulatorProject>): CertificateSnapshot {
  const lessons = buildLessons({
    course, projects, simulatorProgress: {}, completedArticleIds: new Set(), loggedIn: true,
  }).filter((l) => l.available);
  const firstProjectId = courseProjectIds(course)[0];
  const product = firstProjectId ? projects[firstProjectId]?.product : undefined;
  return {
    title: course.title,
    subtitle: product ? `practiced on ${product}` : undefined,
    items: course.modules.map((m) => m.title),
    lessonCount: lessons.length,
    missionCount: lessons.filter((l) => l.kind === 'mission').length,
    estimatedHours: course.estimatedHours,
    projectId: firstProjectId,
  };
}

// Pure Portfolio Review rules shared by the API and the dashboard UI.
// Runtime imports carry `.js` so the Vercel functions (Node ESM) can load them.
import type {
  ActionPriority, AnnotationKind, MentorReview, PaymentMethodKind, PhaseVerdict, PortfolioReviewSettings, PortfolioReviewSource,
  PortfolioReviewStatus, ReviewBankAccount, ReviewPaymentMethod, ReviewSnapshot, ReviewSnapshotAssignment, RevisionResult,
} from '../types/portfolioReview';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator';
import { isPortfolioReady, portfolioPhases } from '../features/qa-simulator/lib/progress.js';

/** Paid work sitting with a mentor: counts toward the mentor's quota. */
export const MENTOR_LOAD_STATUSES: readonly PortfolioReviewStatus[] = ['submitted', 'in_review', 'revision_submitted'];

/** The learner may still cancel (nothing confirmed yet). */
export const MENTEE_CANCELLABLE_STATUSES: readonly PortfolioReviewStatus[] = ['awaiting_payment', 'payment_submitted', 'payment_rejected'];

/** The learner may (re)upload a transfer proof. */
export const PAYMENT_UPLOAD_STATUSES: readonly PortfolioReviewStatus[] = ['awaiting_payment', 'payment_rejected'];

export const REVIEW_STATUS_LABELS: Record<PortfolioReviewStatus, string> = {
  awaiting_payment: 'Menunggu bayar',
  payment_submitted: 'Bukti diunggah',
  payment_rejected: 'Bukti ditolak',
  submitted: 'Antri mentor',
  in_review: 'Dikerjakan',
  reviewed: 'Review selesai',
  revision_submitted: 'Revisi diajukan',
  closed: 'Ditutup',
  expired: 'Kedaluwarsa',
  cancelled: 'Dibatalkan',
};

const TRANSITIONS: Record<PortfolioReviewStatus, readonly PortfolioReviewStatus[]> = {
  // → submitted directly: paid online (Mayar), no proof to check.
  awaiting_payment: ['payment_submitted', 'submitted', 'expired', 'cancelled'],
  payment_submitted: ['submitted', 'payment_rejected', 'cancelled'],
  payment_rejected: ['payment_submitted', 'submitted', 'expired', 'cancelled'],
  submitted: ['in_review', 'submitted', 'cancelled'],
  in_review: ['reviewed', 'submitted', 'cancelled'],
  reviewed: ['revision_submitted', 'closed'],
  revision_submitted: ['closed', 'revision_submitted'],
  closed: [],
  expired: [],
  cancelled: [],
};

export function canTransition(from: PortfolioReviewStatus, to: PortfolioReviewStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export const PAYMENT_WINDOW_HOURS = 48;
export const REVIEW_SLA_WORKING_DAYS = 3;
export const REVISION_SLA_WORKING_DAYS = 2;
export const MENTEE_NOTE_MAX = 500;
export const PAYMENT_PROOF_MAX_BYTES = 2 * 1024 * 1024;
export const PAYMENT_PROOF_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const DEFAULT_MENTOR_QUOTA = 5;

export const DEFAULT_REVIEW_SETTINGS: PortfolioReviewSettings = {
  prices: { splitbill: 99000, ewallet: 129000, ecommerce: 149000 },
  paymentMethods: [],
  mentors: [],
  onlinePayment: false,
};

export const PAYMENT_METHOD_KINDS: readonly PaymentMethodKind[] = ['bank', 'ewallet', 'qris'];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethodKind, string> = { bank: 'Transfer bank', ewallet: 'E-wallet', qris: 'QRIS' };
/** Label of how a review was paid (manual kinds + online). */
export const PAYMENT_CHOICE_LABELS: Record<PaymentMethodKind | 'online', string> = { ...PAYMENT_METHOD_LABELS, online: 'Bayar online' };
export const PAYMENT_METHODS_MAX = 10;

/**
 * Settings as stored, in the current shape. Documents saved before payment
 * methods existed carry one `bank` account: it becomes a single bank method.
 */
export function normalizeReviewSettings(raw: unknown): PortfolioReviewSettings {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const prices = (typeof r.prices === 'object' && r.prices !== null ? r.prices : {}) as Record<string, number>;
  const mentors = Array.isArray(r.mentors) ? (r.mentors as PortfolioReviewSettings['mentors']) : [];
  let paymentMethods = Array.isArray(r.paymentMethods) ? (r.paymentMethods as ReviewPaymentMethod[]) : [];
  const bank = r.bank as Partial<ReviewBankAccount> | undefined;
  if (!Array.isArray(r.paymentMethods) && bank?.bankName && bank.accountNumber && bank.accountName) {
    paymentMethods = [{ id: 'legacybank', kind: 'bank', name: bank.bankName, accountNumber: bank.accountNumber, accountName: bank.accountName }];
  }
  return { prices, paymentMethods, mentors, onlinePayment: r.onlinePayment === true };
}

export const REVIEW_ID_PATTERN = /^rv_[a-z0-9]{12}$/;
const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function newReviewId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return `rv_${Array.from(random(12), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')}`;
}

export function isReviewSource(value: unknown): value is PortfolioReviewSource {
  return value === 'simulator' || (typeof value === 'string' && /^course:[a-z0-9-]{1,80}$/.test(value));
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `days` working days (Mon-Fri, WIB) after `fromIso`, same WIB clock time.
 * A start on a weekend counts from the next Monday's clock time.
 */
export function addWorkingDaysWib(fromIso: string, days: number): string {
  let wib = Date.parse(fromIso) + WIB_OFFSET_MS;
  const weekday = (t: number) => new Date(t).getUTCDay();
  let left = days;
  while (left > 0) {
    wib += DAY_MS;
    const d = weekday(wib);
    if (d !== 0 && d !== 6) left -= 1;
  }
  return new Date(wib - WIB_OFFSET_MS).toISOString();
}

export function paymentDeadline(createdAtIso: string): string {
  return new Date(Date.parse(createdAtIso) + PAYMENT_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
}

/** Awaiting a (re)upload for longer than the payment window. */
export function isPaymentExpired(status: PortfolioReviewStatus, createdAtIso: string, nowIso: string): boolean {
  if (status !== 'awaiting_payment' && status !== 'payment_rejected') return false;
  return Date.parse(nowIso) > Date.parse(paymentDeadline(createdAtIso));
}

export function mentorHasCapacity(activeLoad: number, quota: number): boolean {
  return activeLoad < quota;
}

/** Only a finished project can be reviewed, and only phases its portfolio covers are frozen. */
export function canRequestReview(project: Pick<SimulatorProject, 'phases'>, progress: ProjectProgress | null | undefined): boolean {
  return !!progress && isPortfolioReady(project, progress);
}

export function buildReviewSnapshot(project: SimulatorProject, progress: ProjectProgress, nowIso: string): ReviewSnapshot {
  return {
    projectId: project.id,
    projectTitle: project.title,
    product: project.product,
    takenAt: nowIso,
    phases: portfolioPhases(project, progress).map((phase) => ({
      id: phase.id,
      title: phase.title,
      assignments: phase.assignments.map((a) => {
        const saved = progress.assignments[a.id];
        const content = saved?.content ?? {};
        return {
          id: a.id,
          title: a.title,
          content: {
            ...(content.text !== undefined ? { text: content.text } : {}),
            ...(content.url !== undefined ? { url: content.url } : {}),
            ...(content.items !== undefined ? { items: content.items.map((item) => ({ ...item })) } : {}),
          },
          ...(a.input.type === 'list' ? { fields: a.input.fields.map((f) => ({ id: f.id, label: f.label })) } : {}),
          rubric: a.rubric.map((r) => ({ id: r.id, label: r.label, weight: r.weight })),
          selfRubric: [...(saved?.checkedRubric ?? [])],
        };
      }),
    })),
  };
}

export type TextCheck = { ok: true; value: string } | { ok: false; error: string };

export function validateMenteeNote(value: unknown): TextCheck {
  if (value === undefined || value === null) return { ok: true, value: '' };
  if (typeof value !== 'string') return { ok: false, error: 'Catatan harus berupa teks.' };
  const note = value.trim();
  if (note.length > MENTEE_NOTE_MAX) return { ok: false, error: `Catatan maksimal ${MENTEE_NOTE_MAX} karakter.` };
  return { ok: true, value: note };
}

export function validatePaymentSender(value: unknown): TextCheck {
  const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2) return { ok: false, error: 'Nama pengirim wajib diisi.' };
  if (name.length > 80) return { ok: false, error: 'Nama pengirim maksimal 80 karakter.' };
  return { ok: true, value: name };
}

export function validateRejectReason(value: unknown): TextCheck {
  const reason = typeof value === 'string' ? value.trim() : '';
  if (reason.length < 3) return { ok: false, error: 'Alasan penolakan wajib diisi.' };
  if (reason.length > 300) return { ok: false, error: 'Alasan maksimal 300 karakter.' };
  return { ok: true, value: reason };
}

export type SettingsCheck = { ok: true; settings: PortfolioReviewSettings } | { ok: false; errors: string[] };

const PROJECT_ID = /^[a-z0-9-]{1,40}$/;

export function validateReviewSettings(input: unknown): SettingsCheck {
  const errors: string[] = [];
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;

  const prices: Record<string, number> = {};
  const rawPrices = (typeof raw.prices === 'object' && raw.prices !== null ? raw.prices : {}) as Record<string, unknown>;
  for (const [projectId, price] of Object.entries(rawPrices)) {
    if (!PROJECT_ID.test(projectId)) { errors.push(`prices: project "${projectId}" tidak valid.`); continue; }
    if (typeof price !== 'number' || !Number.isInteger(price) || price < 1000 || price > 10_000_000) {
      errors.push(`prices.${projectId}: harga harus bilangan bulat Rp1.000 sampai Rp10.000.000.`);
      continue;
    }
    prices[projectId] = price;
  }

  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const paymentMethods: ReviewPaymentMethod[] = [];
  const rawMethods = Array.isArray(raw.paymentMethods) ? raw.paymentMethods : [];
  if (rawMethods.length > PAYMENT_METHODS_MAX) errors.push(`paymentMethods: maksimal ${PAYMENT_METHODS_MAX}.`);
  const methodIds = new Set<string>();
  rawMethods.slice(0, PAYMENT_METHODS_MAX).forEach((item, i) => {
    const m = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    const label = `Metode ${i + 1}`;
    const id = typeof m.id === 'string' ? m.id : '';
    const kind = m.kind as PaymentMethodKind;
    const name = text(m.name, 40);
    if (!/^[a-z0-9]{6,24}$/.test(id) || methodIds.has(id)) { errors.push(`${label}: id tidak valid.`); return; }
    if (!PAYMENT_METHOD_KINDS.includes(kind)) { errors.push(`${label}: jenis tidak valid.`); return; }
    if (name.length < 2) { errors.push(`${label}: nama wajib diisi.`); return; }
    if (kind === 'qris') {
      const imageUrl = text(m.imageUrl, 500);
      if (!/^https:\/\/[^\s]+$/.test(imageUrl)) { errors.push(`${label} (${name}): gambar QRIS wajib diunggah.`); return; }
      methodIds.add(id);
      paymentMethods.push({ id, kind, name, imageUrl });
      return;
    }
    const accountNumber = text(m.accountNumber, 40);
    const accountName = text(m.accountName, 80);
    if (!accountNumber || !/^[0-9 +-]+$/.test(accountNumber)) { errors.push(`${label} (${name}): nomor hanya angka, spasi, + atau -.`); return; }
    if (accountName.length < 2) { errors.push(`${label} (${name}): atas nama wajib diisi.`); return; }
    methodIds.add(id);
    paymentMethods.push({ id, kind, name, accountNumber, accountName });
  });

  const mentors: PortfolioReviewSettings['mentors'] = [];
  const seen = new Set<string>();
  for (const slot of Array.isArray(raw.mentors) ? raw.mentors : []) {
    const s = (typeof slot === 'object' && slot !== null ? slot : {}) as Record<string, unknown>;
    const mentorId = typeof s.mentorId === 'string' ? s.mentorId.trim() : '';
    if (!mentorId) { errors.push('mentors: mentorId wajib diisi.'); continue; }
    if (seen.has(mentorId)) { errors.push(`mentors: "${mentorId}" dobel.`); continue; }
    const quota = s.quota === undefined ? DEFAULT_MENTOR_QUOTA : s.quota;
    if (typeof quota !== 'number' || !Number.isInteger(quota) || quota < 1 || quota > 50) {
      errors.push(`mentors.${mentorId}: kuota harus 1 sampai 50.`);
      continue;
    }
    seen.add(mentorId);
    mentors.push({ mentorId, quota });
  }

  const onlinePayment = raw.onlinePayment === true;
  return errors.length > 0 ? { ok: false, errors } : { ok: true, settings: { prices, paymentMethods, mentors, onlinePayment } };
}

/**
 * Requests can be opened: at least one way to pay (online payment or a manual
 * method) and at least one mentor. The API passes settings with
 * `onlinePayment` already off when the gateway isn't configured.
 */
export function reviewsOpen(settings: PortfolioReviewSettings): boolean {
  return (settings.onlinePayment || settings.paymentMethods.length > 0) && settings.mentors.length > 0;
}

/**
 * Public "mulai dari" price for the async review: the cheapest project price,
 * or null when requests aren't open (no payment method / mentor) or no project
 * has a price yet.
 */
export function lowestReviewPrice(settings: PortfolioReviewSettings): number | null {
  if (!reviewsOpen(settings)) return null;
  const prices = Object.values(settings.prices).filter((n) => Number.isFinite(n) && n > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

// ---- stage 2: the mentor's review -------------------------------------------

export const ANNOTATION_KINDS: readonly AnnotationKind[] = ['praise', 'issue', 'suggestion'];
export const PHASE_VERDICTS: readonly PhaseVerdict[] = ['ready', 'almost', 'redo'];
export const ACTION_PRIORITIES: readonly ActionPriority[] = ['high', 'medium', 'low'];

export const ANNOTATION_LABELS: Record<AnnotationKind, string> = { praise: 'Bagus', issue: 'Perlu perbaikan', suggestion: 'Saran' };
export const VERDICT_LABELS: Record<PhaseVerdict, string> = { ready: 'Siap kerja', almost: 'Hampir', redo: 'Perlu ulang' };
export const PRIORITY_LABELS: Record<ActionPriority, string> = { high: 'Tinggi', medium: 'Sedang', low: 'Rendah' };

/** Minimums before a mentor can send a review (PRD, Aturan bisnis). */
export const REVIEW_MIN = { summary: 200, annotations: 3, actions: 2 } as const;
export const REVIEW_LIMITS = { annotationBody: 1000, summary: 3000, actionText: 300, annotations: 200, actions: 20 } as const;

/** The learner sees the mentor's review from these statuses on. */
export const RESULT_VISIBLE_STATUSES: readonly PortfolioReviewStatus[] = ['reviewed', 'revision_submitted', 'closed'];
/** The assigned mentor sees the review from these statuses on (paid). */
export const MENTOR_VISIBLE_STATUSES: readonly PortfolioReviewStatus[] = ['submitted', 'in_review', 'reviewed', 'revision_submitted', 'closed'];
/** Payment confirmed by an admin: unlocks the full answer keys of that simulator project.
 *  Kept separate from MENTOR_VISIBLE_STATUSES on purpose: who may see paid content must not follow mentor UI rules. */
export const PAID_REVIEW_STATUSES: readonly PortfolioReviewStatus[] = ['submitted', 'in_review', 'reviewed', 'revision_submitted', 'closed'];

export const emptyMentorReview = (): MentorReview => ({ annotations: [], rubric: {}, verdicts: {}, summary: '', actions: [] });

export function snapshotAssignments(snapshot: ReviewSnapshot): ReviewSnapshotAssignment[] {
  return snapshot.phases.flatMap((p) => p.assignments);
}

/** Learner's list order: needs their action, result to read, waiting, done; ended requests last. */
const LEARNER_RANK: Record<PortfolioReviewStatus, number> = {
  payment_rejected: 0,
  awaiting_payment: 0,
  reviewed: 1,
  payment_submitted: 2,
  submitted: 2,
  in_review: 2,
  revision_submitted: 2,
  closed: 3,
  expired: 4,
  cancelled: 4,
};

/** Requests that ended without a review (hidden by default in the learner's list). */
export function isEndedReview(status: PortfolioReviewStatus): boolean {
  return status === 'cancelled' || status === 'expired';
}

/** Sorts the learner's reviews by LEARNER_RANK, most recently updated first within a rank. */
export function sortLearnerReviews<T extends { status: PortfolioReviewStatus; updatedAt: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => LEARNER_RANK[a.status] - LEARNER_RANK[b.status] || b.updatedAt.localeCompare(a.updatedAt));
}

export type RowChange = 'changed' | 'new';

export interface AssignmentChange {
  changed: boolean;
  /** Row index in the revised work → how it differs from the same index before. */
  rows: Record<number, RowChange>;
  /** Rows that were there before and are gone now. */
  removedRows: number;
  /** Free text or link edited. */
  textChanged: boolean;
}

/**
 * What the learner changed for the revision, per assignment id (compared by
 * position: list rows keep their order in a snapshot). An assignment missing
 * from `before` counts as changed with every row new.
 */
export function snapshotChanges(before: ReviewSnapshot, after: ReviewSnapshot): Record<string, AssignmentChange> {
  const old = new Map(snapshotAssignments(before).map((a) => [a.id, a]));
  const out: Record<string, AssignmentChange> = {};
  for (const a of snapshotAssignments(after)) {
    const prev = old.get(a.id);
    const items = a.content.items ?? [];
    const prevItems = prev?.content.items ?? [];
    const rows: Record<number, RowChange> = {};
    items.forEach((row, i) => {
      if (i >= prevItems.length) rows[i] = 'new';
      else if (JSON.stringify(row) !== JSON.stringify(prevItems[i])) rows[i] = 'changed';
    });
    const textChanged = (a.content.text ?? '').trim() !== (prev?.content.text ?? '').trim()
      || (a.content.url ?? '').trim() !== (prev?.content.url ?? '').trim();
    const removedRows = Math.max(0, prevItems.length - items.length);
    out[a.id] = { changed: textChanged || removedRows > 0 || Object.keys(rows).length > 0, rows, removedRows, textChanged };
  }
  return out;
}

const ITEM_ID = /^[a-z0-9]{6,24}$/;

export function newItemId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return Array.from(random(10), (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
}

function safeLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const link = value.trim();
  if (!link) return undefined;
  if (link.startsWith('/') && !link.startsWith('//')) return link.slice(0, 300);
  if (/^https:\/\/[^\s]+$/i.test(link)) return link.slice(0, 300);
  return undefined;
}

/** Link accepted on an action item: site-relative or https. */
export function isSafeActionLink(value: string): boolean {
  return safeLink(value) !== undefined;
}

/** The review as sent: action items without text are dropped. */
export function finalizeMentorReview(review: MentorReview): MentorReview {
  return { ...review, actions: review.actions.filter((a) => a.text.trim()) };
}

export type ReviewDraftCheck = { ok: true; review: MentorReview } | { ok: false; errors: string[] };

/**
 * Shape check of a mentor's draft against the snapshot: every annotation,
 * rubric and verdict must point at something that exists in it. Drafts may be
 * incomplete; completeness is `reviewReadiness`.
 */
export function validateMentorReview(input: unknown, snapshot: ReviewSnapshot): ReviewDraftCheck {
  const errors: string[] = [];
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const assignments = new Map(snapshotAssignments(snapshot).map((a) => [a.id, a]));
  const phaseIds = new Set(snapshot.phases.map((p) => p.id));

  const annotations: MentorReview['annotations'] = [];
  const rawAnnotations = Array.isArray(raw.annotations) ? raw.annotations : [];
  if (rawAnnotations.length > REVIEW_LIMITS.annotations) errors.push(`annotations: maksimal ${REVIEW_LIMITS.annotations}.`);
  const seenIds = new Set<string>();
  for (const item of rawAnnotations.slice(0, REVIEW_LIMITS.annotations)) {
    const a = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    const id = typeof a.id === 'string' ? a.id : '';
    const assignment = typeof a.assignmentId === 'string' ? assignments.get(a.assignmentId) : undefined;
    const body = typeof a.body === 'string' ? a.body.trim() : '';
    if (!ITEM_ID.test(id) || seenIds.has(id)) { errors.push('annotations: id tidak valid.'); continue; }
    if (!assignment) { errors.push(`annotations.${id}: assignment tidak ada di snapshot.`); continue; }
    if (!(ANNOTATION_KINDS as readonly unknown[]).includes(a.kind)) { errors.push(`annotations.${id}: jenis tidak valid.`); continue; }
    if (!body) { errors.push(`annotations.${id}: isi catatan kosong.`); continue; }
    if (body.length > REVIEW_LIMITS.annotationBody) { errors.push(`annotations.${id}: maksimal ${REVIEW_LIMITS.annotationBody} karakter.`); continue; }
    let itemIndex: number | null = null;
    if (a.itemIndex !== null && a.itemIndex !== undefined) {
      const rows = assignment.content.items?.length ?? 0;
      if (typeof a.itemIndex !== 'number' || !Number.isInteger(a.itemIndex) || a.itemIndex < 0 || a.itemIndex >= rows) {
        errors.push(`annotations.${id}: baris tidak ada.`);
        continue;
      }
      itemIndex = a.itemIndex;
    }
    seenIds.add(id);
    annotations.push({ id, assignmentId: assignment.id, itemIndex, kind: a.kind as AnnotationKind, body });
  }

  const rubric: MentorReview['rubric'] = {};
  const rawRubric = (typeof raw.rubric === 'object' && raw.rubric !== null ? raw.rubric : {}) as Record<string, unknown>;
  for (const [assignmentId, ticked] of Object.entries(rawRubric)) {
    const assignment = assignments.get(assignmentId);
    if (!assignment) { errors.push(`rubric.${assignmentId}: assignment tidak ada di snapshot.`); continue; }
    const valid = new Set(assignment.rubric.map((r) => r.id));
    if (!Array.isArray(ticked) || !ticked.every((t) => typeof t === 'string' && valid.has(t))) {
      errors.push(`rubric.${assignmentId}: kriteria tidak valid.`);
      continue;
    }
    rubric[assignmentId] = [...new Set(ticked as string[])];
  }

  const verdicts: MentorReview['verdicts'] = {};
  const rawVerdicts = (typeof raw.verdicts === 'object' && raw.verdicts !== null ? raw.verdicts : {}) as Record<string, unknown>;
  for (const [phaseId, verdict] of Object.entries(rawVerdicts)) {
    if (!phaseIds.has(phaseId)) { errors.push(`verdicts.${phaseId}: fase tidak ada di snapshot.`); continue; }
    if (!(PHASE_VERDICTS as readonly unknown[]).includes(verdict)) { errors.push(`verdicts.${phaseId}: verdict tidak valid.`); continue; }
    verdicts[phaseId] = verdict as PhaseVerdict;
  }

  const summary = typeof raw.summary === 'string' ? raw.summary.trim() : '';
  if (summary.length > REVIEW_LIMITS.summary) errors.push(`summary: maksimal ${REVIEW_LIMITS.summary} karakter.`);

  const actions: MentorReview['actions'] = [];
  const rawActions = Array.isArray(raw.actions) ? raw.actions : [];
  if (rawActions.length > REVIEW_LIMITS.actions) errors.push(`actions: maksimal ${REVIEW_LIMITS.actions}.`);
  const seenActions = new Set<string>();
  for (const item of rawActions.slice(0, REVIEW_LIMITS.actions)) {
    const a = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    const id = typeof a.id === 'string' ? a.id : '';
    const text = typeof a.text === 'string' ? a.text.trim() : '';
    if (!ITEM_ID.test(id) || seenActions.has(id)) { errors.push('actions: id tidak valid.'); continue; }
    if (!(ACTION_PRIORITIES as readonly unknown[]).includes(a.priority)) { errors.push(`actions.${id}: prioritas tidak valid.`); continue; }
    if (text.length > REVIEW_LIMITS.actionText) { errors.push(`actions.${id}: maksimal ${REVIEW_LIMITS.actionText} karakter.`); continue; }
    seenActions.add(id);
    // A link that isn't site-relative or https is dropped (never stored), not
    // an error: the mentor may be mid-typing when the draft autosaves.
    const link = safeLink(a.link);
    // The source note may have been deleted since: drop the reference, keep the item.
    const fromNote = typeof a.fromNote === 'string' && annotations.some((n) => n.id === a.fromNote) ? a.fromNote : undefined;
    actions.push({ id, text, priority: a.priority as ActionPriority, ...(link ? { link } : {}), ...(fromNote ? { fromNote } : {}) });
  }

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, review: { annotations, rubric, verdicts, summary: summary.slice(0, REVIEW_LIMITS.summary), actions } };
}

export interface ReviewReadiness {
  ready: boolean;
  assessed: number;
  totalAssignments: number;
  /** Plain-language list of what's still missing, for the mentor's bottom bar. */
  missing: string[];
}

export function reviewReadiness(review: MentorReview, snapshot: ReviewSnapshot): ReviewReadiness {
  const assignments = snapshotAssignments(snapshot);
  const assessed = assignments.filter((a) => review.rubric[a.id] !== undefined).length;
  const phasesWithout = snapshot.phases.filter((p) => !review.verdicts[p.id]).length;
  const actions = review.actions.filter((a) => a.text.trim()).length;
  const missing: string[] = [];
  if (assessed < assignments.length) missing.push(`rubric ${assignments.length - assessed} assignment`);
  if (phasesWithout > 0) missing.push(`verdict ${phasesWithout} fase`);
  if (review.summary.trim().length < REVIEW_MIN.summary) missing.push(`ringkasan minimal ${REVIEW_MIN.summary} karakter`);
  if (review.annotations.length < REVIEW_MIN.annotations) missing.push(`minimal ${REVIEW_MIN.annotations} catatan`);
  if (actions < REVIEW_MIN.actions) missing.push(`minimal ${REVIEW_MIN.actions} action item`);
  return { ready: missing.length === 0, assessed, totalAssignments: assignments.length, missing };
}

export interface ScorePair {
  self: number;
  mentor: number;
}

function percent(assignment: ReviewSnapshotAssignment, ticked: string[]): { score: number; max: number } {
  const max = assignment.rubric.reduce((sum, r) => sum + r.weight, 0);
  const score = assignment.rubric.filter((r) => ticked.includes(r.id)).reduce((sum, r) => sum + r.weight, 0);
  return { score, max };
}

const toPercent = (score: number, max: number) => (max === 0 ? 0 : Math.round((score / max) * 100));

/** Self vs mentor rubric score for one assignment, in percent. */
export function assignmentScores(assignment: ReviewSnapshotAssignment, review: MentorReview): ScorePair {
  const self = percent(assignment, assignment.selfRubric);
  const mentor = percent(assignment, review.rubric[assignment.id] ?? []);
  return { self: toPercent(self.score, self.max), mentor: toPercent(mentor.score, mentor.max) };
}

/** Weighted self vs mentor score over every assignment in the snapshot. */
export function overallScores(snapshot: ReviewSnapshot, review: MentorReview): ScorePair {
  let selfScore = 0; let mentorScore = 0; let max = 0;
  for (const a of snapshotAssignments(snapshot)) {
    const s = percent(a, a.selfRubric);
    const m = percent(a, review.rubric[a.id] ?? []);
    selfScore += s.score; mentorScore += m.score; max += s.max;
  }
  return { self: toPercent(selfScore, max), mentor: toPercent(mentorScore, max) };
}

/** Rubric items the learner ticked but the mentor did not: the biggest learning gaps first by weight. */
export function rubricGaps(snapshot: ReviewSnapshot, review: MentorReview): { assignmentId: string; label: string; weight: number }[] {
  return snapshotAssignments(snapshot)
    .flatMap((a) => a.rubric
      .filter((r) => a.selfRubric.includes(r.id) && !(review.rubric[a.id] ?? []).includes(r.id))
      .map((r) => ({ assignmentId: a.id, label: r.label, weight: r.weight })))
    .sort((x, y) => y.weight - x.weight);
}

/** Rubric items the mentor ticked but the learner did not: met without the learner noticing. */
export function rubricUnderrated(snapshot: ReviewSnapshot, review: MentorReview): { assignmentId: string; label: string; weight: number }[] {
  return snapshotAssignments(snapshot)
    .flatMap((a) => a.rubric
      .filter((r) => (review.rubric[a.id] ?? []).includes(r.id) && !a.selfRubric.includes(r.id))
      .map((r) => ({ assignmentId: a.id, label: r.label, weight: r.weight })))
    .sort((x, y) => y.weight - x.weight);
}

/** Weighted self vs mentor score per phase, in snapshot order. */
export function phaseScores(snapshot: ReviewSnapshot, review: MentorReview): ({ phaseId: string; title: string } & ScorePair)[] {
  return snapshot.phases.map((p) => {
    let selfScore = 0; let mentorScore = 0; let max = 0;
    for (const a of p.assignments) {
      const s = percent(a, a.selfRubric);
      const m = percent(a, review.rubric[a.id] ?? []);
      selfScore += s.score; mentorScore += m.score; max += s.max;
    }
    return { phaseId: p.id, title: p.title, self: toPercent(selfScore, max), mentor: toPercent(mentorScore, max) };
  });
}

export type SelfCalibration = 'accurate' | 'over' | 'under';

/** How close the self-assessment was: within 10 points is accurate, else over- or under-rated. */
export function selfCalibration(scores: ScorePair): SelfCalibration {
  const diff = scores.mentor - scores.self;
  if (Math.abs(diff) < 10) return 'accurate';
  return diff < 0 ? 'over' : 'under';
}

// ---- stage 3: revision, rating, closing --------------------------------------

/** Days after the review is sent during which the learner may ask for the revision round. */
export const REVISION_WINDOW_DAYS = 14;
export const RATING_COMMENT_MAX = 500;
export const REVISION_NOTE_MAX = 1000;

export function revisionDeadline(reviewedAtIso: string): string {
  return new Date(Date.parse(reviewedAtIso) + REVISION_WINDOW_DAYS * DAY_MS).toISOString();
}

export function canRequestRevision(status: PortfolioReviewStatus, reviewedAtIso: string | null, nowIso: string): boolean {
  return status === 'reviewed' && !!reviewedAtIso && Date.parse(nowIso) <= Date.parse(revisionDeadline(reviewedAtIso));
}

export type RatingCheck = { ok: true; rating: number; comment: string } | { ok: false; error: string };

export function validateRating(rating: unknown, comment: unknown): RatingCheck {
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'Rating harus 1 sampai 5.' };
  const text = typeof comment === 'string' ? comment.trim() : '';
  if (text.length > RATING_COMMENT_MAX) return { ok: false, error: `Komentar maksimal ${RATING_COMMENT_MAX} karakter.` };
  return { ok: true, rating, comment: text };
}

export type RevisionResultCheck = { ok: true; result: RevisionResult } | { ok: false; error: string };

/** Every action item of the review must be marked done or not; nothing else. */
export function validateRevisionResult(input: unknown, review: MentorReview): RevisionResultCheck {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const marks = (typeof raw.actions === 'object' && raw.actions !== null ? raw.actions : {}) as Record<string, unknown>;
  const ids = review.actions.map((a) => a.id);
  if (Object.keys(marks).some((k) => !ids.includes(k))) return { ok: false, error: 'Ada action item yang tidak dikenal.' };
  const actions: Record<string, boolean> = {};
  for (const id of ids) {
    if (typeof marks[id] !== 'boolean') return { ok: false, error: 'Tandai setiap action item: sudah atau belum.' };
    actions[id] = marks[id] as boolean;
  }
  const note = typeof raw.note === 'string' ? raw.note.trim() : '';
  if (note.length > REVISION_NOTE_MAX) return { ok: false, error: `Catatan maksimal ${REVISION_NOTE_MAX} karakter.` };
  return { ok: true, result: { actions, note } };
}

// ---- admin: mentor fee recap -----------------------------------------------

export interface MentorFeeRow {
  /** WIB month of the review being sent, "2026-12". */
  month: string;
  mentorId: string;
  mentorName: string;
  reviews: number;
  /** Sum of what learners paid, before the mentor's share. */
  gross: number;
}

const SENT_STATUSES: readonly PortfolioReviewStatus[] = ['reviewed', 'revision_submitted', 'closed'];

/** Sent reviews per mentor per month (WIB), newest month first. Cancelled or unsent reviews don't count. */
export function mentorFeeRecap(
  reviews: readonly { mentorId: string; mentorName: string; status: PortfolioReviewStatus; reviewedAt: string | null; price: number }[]
): MentorFeeRow[] {
  const rows = new Map<string, MentorFeeRow>();
  for (const r of reviews) {
    if (!r.reviewedAt || !SENT_STATUSES.includes(r.status)) continue;
    const month = new Date(Date.parse(r.reviewedAt) + WIB_OFFSET_MS).toISOString().slice(0, 7);
    const key = `${month}|${r.mentorId}`;
    const row = rows.get(key) ?? { month, mentorId: r.mentorId, mentorName: r.mentorName, reviews: 0, gross: 0 };
    row.reviews += 1;
    row.gross += r.price;
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => b.month.localeCompare(a.month) || a.mentorName.localeCompare(b.mentorName));
}

// ---- mentor workspace guidance ------------------------------------------------

/** Where a checklist item sends the mentor. */
export type ReviewJump = { kind: 'assignment'; id: string } | { kind: 'summary' };

export type ReviewChecklistKey = 'rubric' | 'notes' | 'verdicts' | 'summary' | 'actions';

export interface ReviewChecklistItem {
  key: ReviewChecklistKey;
  /** Short chip label, e.g. "Rubric". */
  label: string;
  current: number;
  target: number;
  done: boolean;
  /** One plain sentence: what to do next for this item. */
  hint: string;
  jump: ReviewJump;
}

/** The three stages of a review, in the order a mentor works through them. */
export const REVIEW_STAGES = [
  { key: 'assess', label: 'Nilai setiap assignment', items: ['rubric', 'notes'] },
  { key: 'verdict', label: 'Verdict tiap fase', items: ['verdicts'] },
  { key: 'summary', label: 'Ringkasan & action item', items: ['summary', 'actions'] },
] as const;

export type ReviewStageKey = (typeof REVIEW_STAGES)[number]['key'];

/** What is left before "Kirim review", each with a jump to where it gets done. */
export function reviewChecklist(review: MentorReview, snapshot: ReviewSnapshot): ReviewChecklistItem[] {
  const assignments = snapshotAssignments(snapshot);
  const firstId = assignments[0]?.id ?? '';
  const unassessed = assignments.find((a) => review.rubric[a.id] === undefined);
  const assessed = assignments.length - assignments.filter((a) => review.rubric[a.id] === undefined).length;

  // Verdict: prefer a phase whose assignments are all assessed (ready to judge).
  const phasesWithout = snapshot.phases.filter((p) => !review.verdicts[p.id]);
  const readyPhase = phasesWithout.find((p) => p.assignments.every((a) => review.rubric[a.id] !== undefined));
  const verdictPhase = readyPhase ?? phasesWithout[0];

  const noteless = assignments.find((a) => !review.annotations.some((n) => n.assignmentId === a.id));
  const notes = review.annotations.length;
  const summaryLength = review.summary.trim().length;
  const actions = review.actions.filter((a) => a.text.trim()).length;

  return [
    {
      key: 'rubric', label: 'Rubric', current: assessed, target: assignments.length, done: !unassessed,
      hint: unassessed ? `Centang rubric di "${unassessed.title}".` : 'Semua assignment sudah dinilai.',
      jump: { kind: 'assignment', id: unassessed?.id ?? firstId },
    },
    {
      key: 'notes', label: 'Catatan', current: Math.min(notes, REVIEW_MIN.annotations), target: REVIEW_MIN.annotations,
      done: notes >= REVIEW_MIN.annotations,
      hint: notes >= REVIEW_MIN.annotations ? 'Catatan sudah cukup.' : `Tulis ${REVIEW_MIN.annotations - notes} catatan lagi (per baris atau seluruh assignment).`,
      jump: { kind: 'assignment', id: (noteless ?? assignments[0])?.id ?? firstId },
    },
    {
      key: 'verdicts', label: 'Verdict', current: snapshot.phases.length - phasesWithout.length, target: snapshot.phases.length,
      done: phasesWithout.length === 0,
      hint: verdictPhase ? `Beri verdict untuk fase "${verdictPhase.title}".` : 'Semua fase sudah diberi verdict.',
      jump: { kind: 'assignment', id: verdictPhase?.assignments[0]?.id ?? firstId },
    },
    {
      key: 'summary', label: 'Ringkasan', current: Math.min(summaryLength, REVIEW_MIN.summary), target: REVIEW_MIN.summary,
      done: summaryLength >= REVIEW_MIN.summary,
      hint: summaryLength >= REVIEW_MIN.summary ? 'Ringkasan sudah cukup.' : `Tulis ringkasan untuk mentee (${summaryLength}/${REVIEW_MIN.summary} karakter).`,
      jump: { kind: 'summary' },
    },
    {
      key: 'actions', label: 'Action item', current: Math.min(actions, REVIEW_MIN.actions), target: REVIEW_MIN.actions,
      done: actions >= REVIEW_MIN.actions,
      hint: actions >= REVIEW_MIN.actions ? 'Action item sudah cukup.' : `Tambah ${REVIEW_MIN.actions - actions} action item lagi.`,
      jump: { kind: 'summary' },
    },
  ];
}

/** The stage the mentor is in: the first one with something left, or 'ready'. */
export function reviewStage(items: ReviewChecklistItem[]): ReviewStageKey | 'ready' {
  for (const stage of REVIEW_STAGES) {
    if ((stage.items as readonly string[]).some((key) => !items.find((i) => i.key === key)?.done)) return stage.key;
  }
  return 'ready';
}

/** The single next thing to do, following the stage order (assess → verdict → summary). */
export function nextReviewTask(items: ReviewChecklistItem[]): ReviewChecklistItem | null {
  for (const stage of REVIEW_STAGES) {
    for (const key of stage.items) {
      const item = items.find((i) => i.key === key);
      if (item && !item.done) return item;
    }
  }
  return null;
}

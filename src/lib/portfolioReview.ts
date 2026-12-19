// Pure Portfolio Review rules shared by the API and the dashboard UI.
// Runtime imports carry `.js` so the Vercel functions (Node ESM) can load them.
import type {
  PortfolioReviewSettings, PortfolioReviewSource, PortfolioReviewStatus, ReviewSnapshot,
} from '../types/portfolioReview';
import type { ProjectProgress, SimulatorProject } from '../types/qaSimulator';
import { isPortfolioReady, portfolioPhases } from '../features/qa-simulator/lib/progress.js';

export const REVIEW_STATUSES: readonly PortfolioReviewStatus[] = [
  'awaiting_payment', 'payment_submitted', 'payment_rejected', 'submitted', 'in_review',
  'reviewed', 'revision_submitted', 'closed', 'expired', 'cancelled',
];

/** Statuses that block a second request for the same project. */
export const ACTIVE_REVIEW_STATUSES: readonly PortfolioReviewStatus[] = [
  'awaiting_payment', 'payment_submitted', 'payment_rejected', 'submitted', 'in_review', 'reviewed', 'revision_submitted',
];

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
  awaiting_payment: ['payment_submitted', 'expired', 'cancelled'],
  payment_submitted: ['submitted', 'payment_rejected', 'cancelled'],
  payment_rejected: ['payment_submitted', 'expired', 'cancelled'],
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

export function isReviewStatus(value: unknown): value is PortfolioReviewStatus {
  return typeof value === 'string' && (REVIEW_STATUSES as readonly string[]).includes(value);
}

export const PAYMENT_WINDOW_HOURS = 48;
export const REVIEW_SLA_WORKING_DAYS = 3;
export const REVISION_SLA_WORKING_DAYS = 2;
export const MENTEE_NOTE_MAX = 500;
export const PAYMENT_PROOF_MAX_BYTES = 2 * 1024 * 1024;
export const PAYMENT_PROOF_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const DEFAULT_MENTOR_QUOTA = 5;

export const DEFAULT_REVIEW_SETTINGS: PortfolioReviewSettings = {
  prices: { splitbill: 49000, ewallet: 79000, ecommerce: 79000 },
  bank: { bankName: '', accountNumber: '', accountName: '' },
  mentors: [],
};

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

  const rawBank = (typeof raw.bank === 'object' && raw.bank !== null ? raw.bank : {}) as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const bank = {
    bankName: text(rawBank.bankName, 60),
    accountNumber: text(rawBank.accountNumber, 40),
    accountName: text(rawBank.accountName, 80),
  };
  if (bank.accountNumber && !/^[0-9 -]+$/.test(bank.accountNumber)) errors.push('bank.accountNumber: hanya angka, spasi atau tanda hubung.');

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

  return errors.length > 0 ? { ok: false, errors } : { ok: true, settings: { prices, bank, mentors } };
}

/** Requests can be opened: a bank account to pay into and at least one mentor. */
export function reviewsOpen(settings: PortfolioReviewSettings): boolean {
  const { bankName, accountNumber, accountName } = settings.bank;
  return !!(bankName && accountNumber && accountName) && settings.mentors.length > 0;
}

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

// Where a review stands for the learner: the progress tracker step and the
// one-line "what happens next" used on the list rows and the detail page.
import type { PortfolioReview, PortfolioReviewStatus } from '../../../types/portfolioReview';
import { paymentDeadline } from '../../../lib/portfolioReview';

export const PROGRESS_STEPS = ['Diajukan', 'Pembayaran', 'Direview mentor', 'Hasil review', 'Selesai'] as const;

/** Index of the step in progress (0-based); PROGRESS_STEPS.length when everything is done; null when it ended early. */
export function progressStep(status: PortfolioReviewStatus): number | null {
  switch (status) {
    case 'awaiting_payment':
    case 'payment_submitted':
    case 'payment_rejected':
      return 1;
    case 'submitted':
    case 'in_review':
      return 2;
    case 'reviewed':
    case 'revision_submitted':
      return 3;
    case 'closed':
      return PROGRESS_STEPS.length;
    default:
      return null;
  }
}

export function formatReviewDate(iso: string | null, withTime = false): string {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(iso)) + (withTime ? ' WIB' : '');
}

export type NextStepTone = 'action' | 'waiting' | 'done' | 'ended' | 'problem';

export interface NextStep {
  title: string;
  detail: string;
  tone: NextStepTone;
}

/** What the learner should know or do now. Payment deadlines restart at a rejection (updatedAt). */
export function nextStep(review: Pick<PortfolioReview, 'status' | 'createdAt' | 'updatedAt' | 'slaDueAt' | 'closedAt' | 'paymentRejectReason'>): NextStep {
  const due = formatReviewDate(review.slaDueAt, true);
  switch (review.status) {
    case 'awaiting_payment':
      return { tone: 'action', title: 'Transfer dan unggah bukti', detail: `Sebelum ${formatReviewDate(paymentDeadline(review.createdAt), true)}, supaya pengajuan tetap aktif.` };
    case 'payment_rejected':
      return { tone: 'problem', title: 'Bukti transfer ditolak', detail: `${review.paymentRejectReason ?? 'Bukti tidak sesuai'}. Unggah ulang sebelum ${formatReviewDate(paymentDeadline(review.updatedAt), true)}.` };
    case 'payment_submitted':
      return { tone: 'waiting', title: 'Admin mengecek pembayaran', detail: 'Biasanya selesai dalam 12 jam. Tenggat mentor mulai setelah dikonfirmasi.' };
    case 'submitted':
      return { tone: 'waiting', title: 'Di antrian mentor', detail: `Hasil review paling lambat ${due}.` };
    case 'in_review':
      return { tone: 'waiting', title: 'Mentor sedang membaca hasil project kamu', detail: `Hasil review paling lambat ${due}.` };
    case 'reviewed':
      return { tone: 'action', title: 'Hasil review siap dibaca', detail: 'Kerjakan action item, lalu ajukan revisi dalam 14 hari.' };
    case 'revision_submitted':
      return { tone: 'waiting', title: 'Revisi sedang dicek mentor', detail: `Paling lambat ${due}.` };
    case 'closed':
      return { tone: 'done', title: 'Review selesai', detail: `Ditutup ${formatReviewDate(review.closedAt)}.` };
    case 'expired':
      return { tone: 'ended', title: 'Pengajuan kedaluwarsa', detail: 'Bukti transfer tidak diunggah dalam 48 jam. Ajukan lagi kapan saja.' };
    case 'cancelled':
      return { tone: 'ended', title: 'Pengajuan dibatalkan', detail: 'Ajukan lagi kapan saja.' };
  }
}

/** Calendar days (WIB) from `nowMs` to the deadline: "Hari ini", "Besok", "3 hari lagi", "Lewat tenggat". */
export function dueLabel(dueIso: string, nowMs: number): string {
  const day = (ms: number) => Math.floor((ms + 7 * 3_600_000) / 86_400_000);
  const due = Date.parse(dueIso);
  if (due < nowMs) return 'Lewat tenggat';
  const days = day(due) - day(nowMs);
  if (days <= 0) return 'Hari ini';
  if (days === 1) return 'Besok';
  return `${days} hari lagi`;
}

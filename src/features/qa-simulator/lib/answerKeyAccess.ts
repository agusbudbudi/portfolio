// Answer key access in the QA Simulator. The public simulator JSON carries the
// free items of every key; the rest is served by the API only to a learner
// whose Portfolio Review of that project is payment-confirmed (src/lib/answerKey.ts).
import type { PortfolioReview, PortfolioReviewStatus } from '../../../types/portfolioReview';
import type { FullAnswerKey, PublicAnswerKey, SimulatorAnswerKeyItem } from '../../../types/qaSimulator';
import { PAID_REVIEW_STATUSES } from '../../../lib/portfolioReview';

export function hasPaidReview(reviews: readonly PortfolioReview[] | undefined, projectId: string): boolean {
  return !!reviews?.some((r) => r.projectId === projectId && PAID_REVIEW_STATUSES.includes(r.status));
}

const PENDING_STATUSES: readonly PortfolioReviewStatus[] = ['awaiting_payment', 'payment_submitted', 'payment_rejected'];

export interface PendingReview {
  id: string;
  status: 'awaiting_payment' | 'payment_submitted' | 'payment_rejected';
}

/** Review of this project still waiting for payment or for the admin's confirmation. */
export function pendingReview(reviews: readonly PortfolioReview[] | undefined, projectId: string): PendingReview | null {
  const r = reviews?.find((x) => x.projectId === projectId && PENDING_STATUSES.includes(x.status));
  return r ? { id: r.id, status: r.status as PendingReview['status'] } : null;
}

export interface ResolvedAnswerKey {
  intro?: string;
  visible: SimulatorAnswerKeyItem[];
  /** First locked item (title only), shown half covered; null when nothing is locked. */
  teaser: { title: string; tag?: string } | null;
  lockedCount: number;
}

/** The full key when we have it, else the public part with its lock. */
export function resolveAnswerKey(publicKey: PublicAnswerKey, full: FullAnswerKey | undefined): ResolvedAnswerKey {
  if (full) return { intro: full.intro, visible: full.items, teaser: null, lockedCount: 0 };
  const lockedCount = publicKey.lockedCount ?? 0;
  return { intro: publicKey.intro, visible: publicKey.items, teaser: lockedCount > 0 ? (publicKey.teaser ?? null) : null, lockedCount };
}

export function answerKeyReviewUrl(projectId: string, pending: PendingReview | null): string {
  return pending
    ? `/dashboard/reviews/${pending.id}`
    : `/dashboard/reviews/new?project=${encodeURIComponent(projectId)}&source=simulator`;
}

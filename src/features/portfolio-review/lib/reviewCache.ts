// Review Mentor data shared across screens, with the same stale-while-revalidate
// cache as the QA Course / QA Simulator tabs: what was loaded before renders at
// once and is refreshed in the background. Every write (request, proof, cancel,
// revision, rating, badge, mentor review) calls invalidateReviewData() so the
// next screen refetches instead of showing stale data.
import { createSwrCache } from '../../../lib/swrCache';
import type { MentorQueueItem, PortfolioReview, PortfolioReviewDetail } from '../../../types/portfolioReview';
import { fetchMentorQueue, fetchMyReviews, fetchReview } from './portfolioReviewApi';

const TTL_MS = 60_000;

export const myReviewsCache = createSwrCache<PortfolioReview[]>(TTL_MS);
/** null = the caller is not a verified mentor. */
export const mentorQueueCache = createSwrCache<MentorQueueItem[] | null>(TTL_MS);
export const reviewDetailCache = createSwrCache<PortfolioReviewDetail>(TTL_MS);

export const myReviewsLoader = (token: string) => () => fetchMyReviews(token);
export const mentorQueueLoader = (token: string) => () => fetchMentorQueue(token).catch(() => null);
export const reviewDetailLoader = (token: string, id: string) => () => fetchReview(id, token);
export const detailKey = (token: string, id: string) => `${token}:${id}`;

export function invalidateReviewData(): void {
  myReviewsCache.invalidate();
  mentorQueueCache.invalidate();
  reviewDetailCache.invalidate();
}

/** Warm the list and the mentor queue when the dashboard opens. */
export function prefetchReviewData(token: string): void {
  myReviewsCache.prefetch(token, myReviewsLoader(token), 'Gagal memuat review.');
  mentorQueueCache.prefetch(token, mentorQueueLoader(token), 'Gagal memuat antrian.');
}

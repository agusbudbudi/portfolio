// Who may see the full answer key of an assignment, and the key itself.
// Free items come from the public simulator JSON; the full keys are fetched
// once per project from the API after the learner's Portfolio Review of that
// project is payment-confirmed, or for admins (see src/lib/answerKey.ts).
// Used only by the answer key step, so the rubric steps never fetch anything.
import { createSwrCache } from '../../../lib/swrCache';
import type { ProjectAnswerKeys } from '../../../lib/answerKey';
import type { PublicAnswerKey } from '../../../types/qaSimulator';
import { UnauthorizedError } from '../../../lib/adminApi';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { myReviewsCache } from '../../portfolio-review/lib/reviewCache';
import { fetchMyReviews } from '../../portfolio-review/lib/portfolioReviewApi';
import { apiGetAnswerKeys } from '../lib/simulatorApi';
import { hasPaidReview, pendingReview, resolveAnswerKey, type PendingReview, type ResolvedAnswerKey } from '../lib/answerKeyAccess';

type KeysResult = { keys: ProjectAnswerKeys } | { denied: 'forbidden' | 'unauthorized' };

// Keys only change with a deploy. A refusal is cached too, but only briefly:
// the reviews list may simply have been ahead of the server.
const fullKeysCache = createSwrCache<KeysResult>(5 * 60_000);

const loadKeys = (projectId: string, token: string) => async (): Promise<KeysResult> => {
  try {
    const keys = await apiGetAnswerKeys(projectId, token);
    return keys ? { keys } : { denied: 'forbidden' };
  } catch (err) {
    if (err instanceof UnauthorizedError) return { denied: 'unauthorized' };
    throw err;
  }
};

/** Why the full key is not shown although the learner should have it. */
export type AnswerKeyProblem = 'session_expired' | 'load_failed' | null;

export interface AnswerKeyAccess {
  token: string;
  key: ResolvedAnswerKey;
  /** Still finding out whether the learner paid, or loading the full key. */
  checking: boolean;
  problem: AnswerKeyProblem;
  retry: () => void;
  unlockedByReview: boolean;
  pending: PendingReview | null;
}

export function useAnswerKeyAccess(projectId: string, assignmentId: string, publicKey: PublicAnswerKey): AnswerKeyAccess {
  const token = useAdminAuthStore((s) => s.token) ?? '';
  const isAdmin = useAdminAuthStore((s) => !!s.user?.roles.includes('admin'));
  const reviews = myReviewsCache.useEntry(token, () => (token ? fetchMyReviews(token) : Promise.resolve([])), 'Gagal memuat review.');
  const hasLock = (publicKey.lockedCount ?? 0) > 0;
  const entitled = hasLock && !!token && (isAdmin || hasPaidReview(reviews.value, projectId));

  const keysKey = entitled ? `${token}:${projectId}` : '';
  const fetcher = entitled ? loadKeys(projectId, token) : async (): Promise<KeysResult> => ({ denied: 'forbidden' });
  const keys = fullKeysCache.useEntry(keysKey, fetcher, 'Gagal memuat kunci jawaban.');
  const result = entitled ? keys.value : undefined;

  const full = result && 'keys' in result ? result.keys[assignmentId] : undefined;
  const checking =
    hasLock && ((!!token && !isAdmin && reviews.value === undefined && !reviews.error) || (entitled && keys.value === undefined && !keys.error));

  let problem: AnswerKeyProblem = null;
  if (entitled && !checking) {
    if (result && 'denied' in result && result.denied === 'unauthorized') problem = 'session_expired';
    // 'forbidden': the server says not paid (cancelled meanwhile, or a stale list) → show the paywall.
    else if (!(result && 'denied' in result) && !full) problem = 'load_failed';
  }

  return {
    token,
    key: resolveAnswerKey(publicKey, full),
    checking,
    problem,
    retry: () => { if (entitled) void fullKeysCache.refresh(keysKey, fetcher, 'Gagal memuat kunci jawaban.'); },
    unlockedByReview: !!full && hasLock && !isAdmin,
    pending: pendingReview(reviews.value, projectId),
  };
}

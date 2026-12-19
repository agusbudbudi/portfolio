// Fetch wrappers for /api/portfolio-reviews (see api/_endpoints/portfolio-reviews.ts).
import { ApiError, ConflictError, UnauthorizedError } from '../../../lib/adminApi';
import type {
  AdminPortfolioReview, MentorQueueItem, MentorReview, PortfolioReview, PortfolioReviewDetail, PortfolioReviewSettings,
  PortfolioReviewSource, PublicReviewBadge, ReviewOffer, RevisionResult,
} from '../../../types/portfolioReview';

export interface ReviewOfferResponse extends ReviewOffer {
  projectTitle: string;
  product: string;
  eligible: boolean;
  activeReviewId: string | null;
}

export interface ReviewSettingsResponse {
  settings: PortfolioReviewSettings;
  updatedAt: string | null;
}

const BASE = '/api/portfolio-reviews';

async function request<T>(url: string, token: string, init: RequestInit = {}, fallback = 'Terjadi kesalahan.'): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    let payload: { message?: string; error?: string; errors?: string[]; current?: unknown } = {};
    try { payload = await res.json(); } catch { /* not JSON */ }
    if (res.status === 409 && payload.error === 'conflict') throw new ConflictError(payload.current);
    throw new ApiError(res.status, payload.message || payload.errors?.join(' ') || `${fallback} (HTTP ${res.status})`, payload.errors, payload.error);
  }
  return res.json() as Promise<T>;
}

export function fetchReviewOffer(projectId: string, token: string): Promise<ReviewOfferResponse> {
  return request(`${BASE}/offer?project=${encodeURIComponent(projectId)}&t=${Date.now()}`, token, {}, 'Gagal memuat penawaran review');
}

export async function fetchMyReviews(token: string): Promise<PortfolioReview[]> {
  const body = await request<{ items: PortfolioReview[] }>(`${BASE}?t=${Date.now()}`, token, {}, 'Gagal memuat review');
  return body.items;
}

export function fetchReview(id: string, token: string): Promise<PortfolioReviewDetail> {
  return request(`${BASE}/${encodeURIComponent(id)}?t=${Date.now()}`, token, {}, 'Gagal memuat review');
}

export function createReview(
  input: { projectId: string; mentorId: string; note: string; source: PortfolioReviewSource },
  token: string
): Promise<PortfolioReview> {
  return request(BASE, token, { method: 'POST', body: JSON.stringify(input) }, 'Gagal membuat pengajuan');
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadPaymentProof(id: string, file: File, sender: string, token: string): Promise<PortfolioReview> {
  const dataBase64 = await fileToBase64(file);
  return request(`${BASE}/${encodeURIComponent(id)}/payment`, token, {
    method: 'PUT',
    body: JSON.stringify({ filename: file.name, contentType: file.type, dataBase64, sender }),
  }, 'Gagal mengunggah bukti');
}

/** Object URL of the transfer proof (owner or admin). Revoke it when done. */
export async function fetchPaymentProofUrl(id: string, token: string): Promise<string> {
  const res = await fetch(`${BASE}/${encodeURIComponent(id)}/payment-proof`, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, `Gagal memuat bukti transfer (HTTP ${res.status}).`);
  return URL.createObjectURL(await res.blob());
}

export function cancelReview(id: string, token: string, asAdmin = false): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/cancel`, token, { method: 'POST', body: JSON.stringify({ asAdmin }) }, 'Gagal membatalkan');
}

// ---- admin -----------------------------------------------------------------

export async function fetchAdminReviews(token: string): Promise<AdminPortfolioReview[]> {
  const body = await request<{ items: AdminPortfolioReview[] }>(`${BASE}/admin?t=${Date.now()}`, token, {}, 'Gagal memuat review');
  return body.items;
}

export function fetchReviewSettings(token: string): Promise<ReviewSettingsResponse> {
  return request(`${BASE}/settings?t=${Date.now()}`, token, {}, 'Gagal memuat pengaturan');
}

export function saveReviewSettings(settings: PortfolioReviewSettings, expectedUpdatedAt: string | null, token: string): Promise<ReviewSettingsResponse> {
  return request(`${BASE}/settings`, token, { method: 'PUT', body: JSON.stringify({ settings, expectedUpdatedAt }) }, 'Gagal menyimpan pengaturan');
}

export function confirmReviewPayment(id: string, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/payment/confirm`, token, { method: 'POST', body: '{}' }, 'Gagal konfirmasi');
}

export function rejectReviewPayment(id: string, reason: string, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/payment/reject`, token, { method: 'POST', body: JSON.stringify({ reason }) }, 'Gagal menolak');
}

export function reassignReview(id: string, mentorId: string, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/reassign`, token, { method: 'POST', body: JSON.stringify({ mentorId }) }, 'Gagal mengalihkan');
}

// ---- mentor + result (stage 2) ---------------------------------------------

/** The caller's review queue; null when they are not a verified mentor. */
export async function fetchMentorQueue(token: string): Promise<MentorQueueItem[] | null> {
  try {
    const body = await request<{ items: MentorQueueItem[] }>(`${BASE}/queue?t=${Date.now()}`, token, {}, 'Gagal memuat antrian');
    return body.items;
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return null;
    throw err;
  }
}

export function startMentorReview(id: string, token: string): Promise<PortfolioReviewDetail> {
  return request(`${BASE}/${encodeURIComponent(id)}/start`, token, { method: 'POST', body: '{}' }, 'Gagal membuka review');
}

/** Autosave. Throws ConflictError (current = PortfolioReviewDetail) when another tab saved first. */
export function saveMentorReviewDraft(id: string, review: MentorReview, expectedUpdatedAt: string, token: string): Promise<{ updatedAt: string }> {
  return request(`${BASE}/${encodeURIComponent(id)}/review`, token, { method: 'PUT', body: JSON.stringify({ review, expectedUpdatedAt }) }, 'Gagal menyimpan draft');
}

export function submitMentorReview(id: string, review: MentorReview, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/submit`, token, { method: 'POST', body: JSON.stringify({ review }) }, 'Gagal mengirim review');
}

export async function setReviewActionDone(id: string, actionId: string, done: boolean, token: string): Promise<Record<string, string>> {
  const body = await request<{ actionsDone: Record<string, string> }>(
    `${BASE}/${encodeURIComponent(id)}/actions/${encodeURIComponent(actionId)}`, token,
    { method: 'PUT', body: JSON.stringify({ done }) }, 'Gagal menyimpan'
  );
  return body.actionsDone;
}

// ---- revision, rating, badge (stage 3) ---------------------------------------

export function requestReviewRevision(id: string, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/revision`, token, { method: 'POST', body: '{}' }, 'Gagal mengajukan revisi');
}

export function submitRevisionCheck(id: string, result: RevisionResult, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/revision-result`, token, { method: 'POST', body: JSON.stringify(result) }, 'Gagal menyimpan hasil revisi');
}

/** Close without using the revision round (reviewed), or rate a closed review once. */
export function rateReview(id: string, mode: 'close' | 'rating', rating: number, comment: string, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/${mode}`, token, { method: 'POST', body: JSON.stringify({ rating, comment }) }, 'Gagal menyimpan rating');
}

export function setReviewBadgeHidden(id: string, hidden: boolean, token: string): Promise<{ ok: true }> {
  return request(`${BASE}/${encodeURIComponent(id)}/badge`, token, { method: 'PUT', body: JSON.stringify({ hidden }) }, 'Gagal menyimpan');
}

export type OwnReviewBadge = PublicReviewBadge & { reviewId: string; hidden: boolean };

export async function fetchOwnReviewBadge(projectId: string, token: string): Promise<OwnReviewBadge | null> {
  const body = await request<{ badge: OwnReviewBadge | null }>(`${BASE}/badge?project=${encodeURIComponent(projectId)}&t=${Date.now()}`, token, {}, 'Gagal memuat badge');
  return body.badge;
}

/** Public: the badge behind a shared portfolio link. Never throws; null on any failure. */
export async function fetchPublicReviewBadge(shareId: string): Promise<PublicReviewBadge | null> {
  try {
    const res = await fetch(`${BASE}/public/by-share/${encodeURIComponent(shareId)}`);
    if (!res.ok) return null;
    return ((await res.json()) as { badge: PublicReviewBadge | null }).badge;
  } catch {
    return null;
  }
}

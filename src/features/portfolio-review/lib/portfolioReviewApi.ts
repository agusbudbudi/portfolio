// Fetch wrappers for /api/portfolio-reviews (see api/_endpoints/portfolio-reviews.ts).
import { ApiError, ConflictError, UnauthorizedError } from '../../../lib/adminApi';
import type {
  AdminPortfolioReview, MentorQueueItem, MentorReview, OnlineCheckout, PortfolioReview, PortfolioReviewDetail, PortfolioReviewSettings,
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
  /** MAYAR_API_KEY + MAYAR_WEBHOOK_TOKEN are set on this deployment. */
  onlineAvailable: boolean;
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

export function fileToBase64(file: File): Promise<string> {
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

export async function uploadPaymentProof(id: string, methodId: string, file: File, sender: string, token: string): Promise<PortfolioReview> {
  const dataBase64 = await fileToBase64(file);
  return request(`${BASE}/${encodeURIComponent(id)}/payment`, token, {
    method: 'PUT',
    body: JSON.stringify({ methodId, filename: file.name, contentType: file.type, dataBase64, sender }),
  }, 'Gagal mengunggah bukti');
}

/** Open (or reuse) the Mayar checkout for this review; the caller sends the learner to `url`. */
export function startReviewCheckout(id: string, token: string): Promise<OnlineCheckout> {
  return request(`${BASE}/${encodeURIComponent(id)}/checkout`, token, { method: 'POST' }, 'Gagal membuka pembayaran');
}

export type CheckoutOutcome = 'fulfilled' | 'already_fulfilled' | 'needs_refund' | 'unpaid';

/** Ask the server to check the payment with Mayar (after returning from the checkout). */
export function syncReviewCheckout(id: string, token: string): Promise<{ outcome: CheckoutOutcome; review: PortfolioReviewDetail | null }> {
  return request(`${BASE}/${encodeURIComponent(id)}/checkout/sync`, token, { method: 'POST' }, 'Gagal mengecek pembayaran');
}

export interface PaymentProofFile {
  blob: Blob;
  isImage: boolean;
  /** data: URL for an image preview. The CSP allows data: images but not blob: or <object>. */
  previewUrl: string | null;
  filename: string;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file.'));
    reader.readAsDataURL(blob);
  });
}

/** A private proof file at `url`, fetched with the session token (proofs never have a public URL). */
export async function fetchProofFile(url: string, token: string, name: string): Promise<PaymentProofFile> {
  const res = await fetch(url, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, `Gagal memuat bukti transfer (HTTP ${res.status}).`);
  const blob = await res.blob();
  const isImage = blob.type.startsWith('image/');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[blob.type] ?? 'bin';
  return { blob, isImage, previewUrl: isImage ? await readAsDataUrl(blob) : null, filename: `bukti-transfer-${name}.${ext}` };
}

/** The transfer proof of a review (owner or admin). */
export function fetchPaymentProof(id: string, token: string): Promise<PaymentProofFile> {
  return fetchProofFile(`${BASE}/${encodeURIComponent(id)}/payment-proof`, token, id);
}

/** Save the proof to the device (a download is not subject to the page CSP, unlike opening a blob: URL). */
export function downloadPaymentProof(file: PaymentProofFile): void {
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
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

/** Public: cheapest async review price ("mulai dari"), null when not open or on any error. Never throws. */
export async function fetchReviewPricing(): Promise<number | null> {
  try {
    const res = await fetch(`${BASE}/public/pricing`);
    if (!res.ok) return null;
    const { from } = (await res.json()) as { from: number | null };
    return typeof from === 'number' && from > 0 ? from : null;
  } catch {
    return null;
  }
}

/** Public: the badge on a simulator certificate's verification page. Never throws. */
export async function fetchCertificateReviewBadge(code: string): Promise<PublicReviewBadge | null> {
  try {
    const res = await fetch(`${BASE}/public/by-certificate/${encodeURIComponent(code)}`);
    if (!res.ok) return null;
    return ((await res.json()) as { badge: PublicReviewBadge | null }).badge;
  } catch {
    return null;
  }
}

export interface ReviewPriceItem { projectId: string; title: string; difficulty: string; price: number }

/** Review price per simulator project (public; empty while reviews are closed). */
export async function fetchReviewPriceList(): Promise<ReviewPriceItem[]> {
  try {
    const res = await fetch('/api/portfolio-reviews/public/pricing');
    if (!res.ok) return [];
    const body = (await res.json()) as { items?: ReviewPriceItem[] };
    return Array.isArray(body.items) ? body.items : [];
  } catch {
    return [];
  }
}

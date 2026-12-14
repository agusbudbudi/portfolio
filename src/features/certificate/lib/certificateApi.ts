import { ApiError, UnauthorizedError } from '../../../lib/adminApi';
import type { AdminCertificate, Certificate, CertificateKind, PublicCertificate } from '../../../types/certificate';

async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string };
    return body.message || fallback;
  } catch {
    return fallback;
  }
}

export interface IssueResult {
  certificate: Certificate;
  /** true on the first issue (HTTP 201), false when it already existed. */
  created: boolean;
}

/**
 * Issue (or fetch the already issued) certificate for a finished program.
 * programId: simulator project id, or the course slug.
 */
export async function issueCertificate(kind: CertificateKind, programId: string, token: string): Promise<IssueResult> {
  const res = await fetch('/api/certificates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ kind, programId }),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res, `Gagal menyiapkan sertifikat (HTTP ${res.status}).`));
  return { certificate: (await res.json()) as Certificate, created: res.status === 201 };
}

export async function renameCertificate(code: string, name: string, token: string): Promise<Certificate> {
  const res = await fetch(`/api/certificates/${encodeURIComponent(code)}/name`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name }),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res, `Gagal menyimpan nama (HTTP ${res.status}).`));
  return res.json();
}

/** The signed-in learner's certificates. */
export async function fetchMyCertificates(token: string): Promise<Certificate[]> {
  const res = await fetch(`/api/certificates?t=${Date.now()}`, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res, `Gagal memuat sertifikat (HTTP ${res.status}).`));
  const body = (await res.json()) as { items: Certificate[] };
  return body.items;
}

/** Admin: every certificate with its owner. */
export async function fetchAdminCertificates(token: string): Promise<AdminCertificate[]> {
  const res = await fetch(`/api/certificates/admin?t=${Date.now()}`, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res, `Gagal memuat sertifikat (HTTP ${res.status}).`));
  const body = (await res.json()) as { items: AdminCertificate[] };
  return body.items;
}

/** Admin: revoke a certificate; the public page then says it is no longer valid. */
export async function revokeCertificateAdmin(code: string, reason: string, token: string): Promise<void> {
  const res = await fetch(`/api/certificates/${encodeURIComponent(code)}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res, `Gagal mencabut sertifikat (HTTP ${res.status}).`));
}

/**
 * The active certificates behind a public portfolio share link (simulator +
 * related courses). Optional on that page, so any failure resolves to []
 * (the portfolio still renders).
 */
export async function fetchCertificatesByShare(shareId: string): Promise<PublicCertificate[]> {
  try {
    const res = await fetch(`/api/certificates/public/by-share/${encodeURIComponent(shareId)}`);
    if (!res.ok) return [];
    const body = (await res.json()) as { items?: PublicCertificate[] };
    return body.items ?? [];
  } catch {
    return [];
  }
}

/** null = no such certificate. */
export async function fetchPublicCertificate(code: string): Promise<PublicCertificate | null> {
  const res = await fetch(`/api/certificates/public/${encodeURIComponent(code)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(res.status, `Gagal memuat sertifikat (HTTP ${res.status}).`);
  return res.json();
}

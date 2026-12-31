// Fetch wrappers for /api/kits (api/_endpoints/kits.ts).
import { ApiError, ConflictError, UnauthorizedError } from '../../../lib/adminApi';
import { fileToBase64 } from '../../portfolio-review/lib/portfolioReviewApi';
import type { Kit, KitEdit, KitLockedInfo, KitOutline, KitSectionView, KitSummary, MyKit } from '../../../types/kit';

/** 403 of a kit the caller can't open (not bought, or a pre-order not open yet). */
export class KitLockedError extends Error {
  readonly info: KitLockedInfo;
  constructor(info: KitLockedInfo) {
    super(info.message);
    this.info = info;
  }
}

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
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    let payload: { message?: string; error?: string; errors?: string[]; current?: unknown; productSlug?: string | null; availableFrom?: string } = {};
    try { payload = await res.json(); } catch { /* not JSON */ }
    if (res.status === 403 && (payload.error === 'not_owned' || payload.error === 'not_yet')) throw new KitLockedError(payload as KitLockedInfo);
    if (res.status === 409 && payload.error === 'conflict') throw new ConflictError(payload.current);
    throw new ApiError(res.status, payload.message || payload.errors?.join(' ') || `${fallback} (HTTP ${res.status})`, payload.errors, payload.error);
  }
  return res.json() as Promise<T>;
}

// ---- buyer -------------------------------------------------------------------

export async function fetchMyKits(token: string): Promise<MyKit[]> {
  return (await request<{ kits: MyKit[] }>('/api/kits/mine', token, {}, 'Gagal memuat kit')).kits;
}

export function fetchKitOutline(slug: string, token: string): Promise<KitOutline> {
  return request(`/api/kits/${encodeURIComponent(slug)}`, token, {}, 'Gagal memuat kit');
}

export function fetchKitSection(slug: string, sectionId: string, token: string): Promise<KitSectionView> {
  return request(`/api/kits/${encodeURIComponent(slug)}/sections/${encodeURIComponent(sectionId)}`, token, {}, 'Gagal memuat bagian kit');
}

/** Signed download link (5 minutes, this account only). */
export async function fetchKitFileLink(slug: string, fileId: string, token: string): Promise<string> {
  const body = await request<{ url: string }>(`/api/kits/${encodeURIComponent(slug)}/files/${encodeURIComponent(fileId)}/link`, token, { method: 'POST' }, 'Gagal menyiapkan unduhan');
  return body.url;
}

// ---- admin -------------------------------------------------------------------

export async function fetchAdminKits(token: string): Promise<KitSummary[]> {
  return (await request<{ kits: KitSummary[] }>('/api/kits/admin', token, {}, 'Gagal memuat kit')).kits;
}

export function fetchAdminKit(id: string, token: string): Promise<Kit> {
  return request(`/api/kits/admin/${encodeURIComponent(id)}`, token, {}, 'Gagal memuat kit');
}

export function createKit(edit: KitEdit, token: string): Promise<Kit> {
  return request('/api/kits/admin', token, { method: 'POST', body: JSON.stringify(edit) }, 'Gagal membuat kit');
}

export function saveKit(kit: Kit, token: string): Promise<Kit> {
  const edit: KitEdit = { slug: kit.slug, title: kit.title, description: kit.description, status: kit.status, sections: kit.sections };
  return request(`/api/kits/admin/${encodeURIComponent(kit.id)}`, token, {
    method: 'PUT',
    headers: { 'x-kit-updated-at': kit.updatedAt },
    body: JSON.stringify(edit),
  }, 'Gagal menyimpan kit');
}

export function deleteKit(id: string, token: string): Promise<void> {
  return request(`/api/kits/admin/${encodeURIComponent(id)}`, token, { method: 'DELETE' }, 'Gagal menghapus kit');
}

export async function uploadKitFile(kitId: string, file: File, token: string): Promise<{ path: string; size: number }> {
  return request(`/api/kits/admin/${encodeURIComponent(kitId)}/files`, token, {
    method: 'POST',
    body: JSON.stringify({ name: file.name, dataBase64: await fileToBase64(file) }),
  }, 'Upload gagal');
}

export interface KitReader {
  userId: string;
  name: string | null;
  email: string | null;
  opens: number;
  downloads: number;
  ips30d: number;
  devices30d: number;
  lastAt: string;
}

export async function fetchKitReaders(kitId: string, token: string): Promise<KitReader[]> {
  return (await request<{ readers: KitReader[] }>(`/api/kits/admin/${encodeURIComponent(kitId)}/readers`, token, {}, 'Gagal memuat pembaca')).readers;
}

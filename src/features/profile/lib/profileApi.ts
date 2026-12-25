import { ApiError, UnauthorizedError } from '../../../lib/adminApi';
import type { AccountProfile } from '../../../types/profile';

// Client for /api/profile (own account). See api/_endpoints/profile.ts.

async function send(method: 'GET' | 'PATCH' | 'PUT' | 'DELETE', url: string, token: string, body?: unknown): Promise<AccountProfile> {
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    const resBody = await res.json().catch(() => null);
    throw new ApiError(res.status, resBody?.message ?? `Gagal memproses profil (HTTP ${res.status}).`, undefined, resBody?.error);
  }
  return res.json();
}

export const fetchProfile = (token: string) => send('GET', '/api/profile', token);
export const saveProfileName = (name: string, token: string) => send('PATCH', '/api/profile/name', token, { name });
export const resetProfileName = (token: string) => send('DELETE', '/api/profile/name', token);
export const saveProfileCv = (url: string | null, token: string) => send('PUT', '/api/profile/cv', token, { url });

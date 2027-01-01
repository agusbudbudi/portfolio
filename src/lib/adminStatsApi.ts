// Fetch wrappers for the superadmin Insights page → /api/admin-stats.
import { ApiError, UnauthorizedError } from './adminApi';
import type { AdminActions, AdminStats, AdminStatsRange } from '../types/adminStats';

async function get<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new UnauthorizedError();
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.message ?? `Gagal memuat statistik (HTTP ${res.status}).`);
  return json as T;
}

export const apiGetAdminActions = (token: string) => get<AdminActions>('/api/admin-stats/actions', token);

export const apiGetAdminStats = (range: AdminStatsRange, token: string, opts: { fresh?: boolean } = {}) =>
  get<AdminStats>(`/api/admin-stats?range=${range}${opts.fresh ? '&fresh=1' : ''}`, token);

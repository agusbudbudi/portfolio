// Fetch wrappers for /api/community. Kept apart from adminApi because members
// use most of these.
import { ApiError, UnauthorizedError } from './adminApi';
import type {
  CommunityChanges, CommunityInfo, CommunityMemberAction, CommunityMemberRecord, CommunityMessage, CommunityTimeline,
  CommunityReport, CommunityVisibility,
} from '../types/community';

async function request<T>(path: string, token: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api/community${path}`, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.message ?? `Permintaan gagal (HTTP ${res.status}).`);
  }
  return res.json();
}

export const apiGetCommunity = (token: string) => request<CommunityInfo>('', token);
export const apiJoinCommunity = (token: string, answer: string) =>
  request<CommunityInfo>('/join', token, 'POST', { answer, acceptGuidelines: true });
export const apiCancelCommunityRequest = (token: string) => request<CommunityInfo>('/join', token, 'DELETE');
export const apiLeaveCommunity = (token: string) => request<CommunityInfo>('/leave', token, 'POST');
export const apiMarkCommunitySeen = (token: string, lastReadId?: number) =>
  request<CommunityInfo>('/read', token, 'POST', lastReadId ? { lastReadId } : {});
export const apiSetCommunityVisibility = (token: string, visibility: CommunityVisibility) =>
  request<CommunityInfo>('', token, 'PATCH', { visibility });
export const apiListCommunityMembers = (token: string) =>
  request<{ members: CommunityMemberRecord[] }>('/members', token);
export const apiActOnCommunityMember = (
  token: string,
  userId: string,
  action: CommunityMemberAction | 'mute' | 'unmute',
  extra: { hours?: number; deleteMessages?: boolean; reason?: string } = {},
) => request<{ members: CommunityMemberRecord[] }>('/members', token, 'PATCH', { userId, action, ...extra });
export const apiReportCommunityMessage = (token: string, id: number, reason: string) =>
  request<{ ok: true }>(`/messages/${id}/report`, token, 'POST', { reason });
export const apiReactToCommunityMessage = (token: string, id: number, emoji: string, on: boolean) =>
  request<{ message: CommunityMessage }>(`/messages/${id}/reaction`, token, 'POST', { emoji, on });
export const apiPinCommunityMessage = (token: string, id: number, pin: boolean) =>
  request<{ pinned: CommunityMessage | null }>(`/messages/${id}/pin`, token, pin ? 'POST' : 'DELETE');
export const apiListCommunityReports = (token: string) => request<{ reports: CommunityReport[] }>('/reports', token);
export const apiActOnCommunityReport = (token: string, reportId: number, action: 'delete' | 'dismiss') =>
  request<{ reports: CommunityReport[] }>('/reports', token, 'PATCH', { reportId, action });

export const apiGetCommunityTimeline = (token: string, before?: number) =>
  request<CommunityTimeline>(`/messages${before ? `?before=${before}` : ''}`, token);
export const apiGetCommunityChanges = (token: string, after: number) =>
  request<CommunityChanges>(`/messages?after=${after}`, token);
export const apiGetCommunityThread = (token: string, rootId: number) =>
  request<{ root: CommunityMessage; replies: CommunityMessage[] }>(`/messages/${rootId}/thread`, token);
export const apiSendCommunityMessage = (token: string, body: string, clientId: string, threadRootId: number | null) =>
  request<{ message: CommunityMessage }>('/messages', token, 'POST', { body, clientId, threadRootId });
export const apiPreviewCommunityMessage = (token: string, id: number) =>
  request<{ message: CommunityMessage }>(`/messages/${id}/preview`, token, 'POST');
export const apiDeleteCommunityMessage = (token: string, id: number) =>
  request<{ message: CommunityMessage }>(`/messages/${id}`, token, 'DELETE');
export const apiEditCommunityMessage = (token: string, id: number, body: string) =>
  request<{ message: CommunityMessage }>(`/messages/${id}`, token, 'PATCH', { body });

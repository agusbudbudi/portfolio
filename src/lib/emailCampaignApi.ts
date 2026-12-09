// Fetch wrappers for the admin Email Campaign tab and the public
// unsubscribe page → /api/email-campaigns and /api/email.
import { ApiError, UnauthorizedError } from './adminApi';
import type {
  EmailCampaign, EmailCampaignData, EmailRecipientRow, EmailSegment, EmailSendBatchResult,
} from '../types/emailCampaign';

async function request<T>(method: string, url: string, token: string | null, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && token) throw new UnauthorizedError();
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const message = json?.errors?.[0] ?? json?.message ?? `Permintaan gagal (HTTP ${res.status}).`;
    throw new ApiError(res.status, message, json?.errors);
  }
  return json as T;
}

const BASE = '/api/email-campaigns';
const enc = encodeURIComponent;

export const apiListEmailCampaigns = (token: string) =>
  request<{ campaigns: EmailCampaign[] }>('GET', BASE, token);

export const apiGetEmailCampaign = (id: string, token: string) =>
  request<EmailCampaign>('GET', `${BASE}/${enc(id)}`, token);

export const apiCreateEmailCampaign = (data: EmailCampaignData, token: string) =>
  request<EmailCampaign>('POST', BASE, token, data);

export const apiUpdateEmailCampaign = (id: string, data: EmailCampaignData, token: string) =>
  request<EmailCampaign>('PUT', `${BASE}/${enc(id)}`, token, data);

export const apiDeleteEmailCampaign = (id: string, token: string) =>
  request<void>('DELETE', `${BASE}/${enc(id)}`, token);

export interface SegmentCount {
  count: number;
  /** Manual list only: addresses that are not registered users. */
  unknown?: string[];
  /** Manual list only: registered but unsubscribed or blocked. */
  excluded?: string[];
}

export const apiCountEmailSegment = (segment: EmailSegment, token: string) =>
  request<SegmentCount>('POST', `${BASE}/segment-count`, token, { segment });

export const apiPreviewEmail = (data: EmailCampaignData, token: string) =>
  request<{ subject: string; html: string; text: string }>('POST', `${BASE}/preview`, token, data);

export const apiSendTestEmail = (id: string, token: string) =>
  request<{ campaign: EmailCampaign; to: string }>('POST', `${BASE}/${enc(id)}/test`, token);

export const apiSendEmailBatch = (id: string, token: string) =>
  request<EmailSendBatchResult>('POST', `${BASE}/${enc(id)}/send`, token);

export const apiListEmailRecipients = (id: string, token: string) =>
  request<{ recipients: EmailRecipientRow[] }>('GET', `${BASE}/${enc(id)}/recipients`, token);

// ---------- public unsubscribe ----------

const unsubscribeUrl = (userId: string, token: string) => `/api/email/unsubscribe?u=${enc(userId)}&t=${enc(token)}`;

export const apiUnsubscribeStatus = (userId: string, token: string) =>
  request<{ subscribed: boolean }>('GET', unsubscribeUrl(userId, token), null);

export const apiSetSubscription = (userId: string, token: string, subscribed: boolean) =>
  request<{ subscribed: boolean }>('POST', unsubscribeUrl(userId, token), null, subscribed ? { action: 'resubscribe' } : {});

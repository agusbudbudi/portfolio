// Minimal Resend REST client (https://resend.com/docs/api-reference): plain
// fetch, so no SDK dependency. Only what broadcast needs: one email (test
// send) and the batch endpoint (up to 100 emails per call).

const API = 'https://api.resend.com';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
  /** Resend tags: letters, numbers, _ and - only. */
  tags?: { name: string; value: string }[];
}

export interface EmailConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
}

export type SendResult =
  | { ok: true; ids: string[] }
  /** retryable: rate limit, quota, a concurrent idempotent request, or a server/network error — try the same batch again later. */
  | { ok: false; retryable: boolean; message: string };

/** Reads the env vars; null when RESEND_API_KEY or EMAIL_FROM is missing. */
export function emailConfigFromEnv(): EmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return null;
  return { apiKey, from, replyTo: process.env.EMAIL_REPLY_TO || undefined };
}

function toPayload(config: EmailConfig, email: OutgoingEmail) {
  return {
    from: config.from,
    to: [email.to],
    subject: email.subject,
    html: email.html,
    text: email.text,
    ...(config.replyTo ? { reply_to: config.replyTo } : {}),
    ...(email.headers ? { headers: email.headers } : {}),
    ...(email.tags ? { tags: email.tags } : {}),
  };
}

async function post(config: EmailConfig, path: string, body: unknown, idempotencyKey?: string): Promise<SendResult & { data?: unknown }> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return { ok: false, retryable: true, message: `Gagal menghubungi Resend: ${err instanceof Error ? err.message : 'network error'}` };
  }
  const json = (await res.json().catch(() => null)) as { message?: string; name?: string; data?: unknown; id?: string } | null;
  if (!res.ok) {
    const detail = json?.message ?? `HTTP ${res.status}`;
    if (res.status === 429) {
      return { ok: false, retryable: true, message: `Batas kirim Resend tercapai (${detail}). Coba lanjutkan nanti.` };
    }
    if (res.status === 409) {
      // Same idempotency key still in flight (or reused with other content):
      // the emails may well be going out, so never mark them failed.
      return { ok: false, retryable: true, message: `Pengiriman batch ini masih diproses Resend (${detail}). Coba lanjutkan sebentar lagi.` };
    }
    return { ok: false, retryable: res.status >= 500, message: `Resend menolak: ${detail}` };
  }
  return { ok: true, ids: [], data: json };
}

export async function sendEmail(config: EmailConfig, email: OutgoingEmail, idempotencyKey?: string): Promise<SendResult> {
  const result = await post(config, '/emails', toPayload(config, email), idempotencyKey);
  if (!result.ok) return result;
  const id = (result.data as { id?: string } | null)?.id;
  return { ok: true, ids: id ? [id] : [] };
}

/**
 * Sends up to 100 emails in one call. The idempotency key makes a retry of
 * the same batch (e.g. after a timeout that hid a success) a no-op at Resend
 * for 24 hours instead of a second delivery.
 */
export async function sendBatch(config: EmailConfig, emails: OutgoingEmail[], idempotencyKey: string): Promise<SendResult> {
  const result = await post(config, '/emails/batch', emails.map((e) => toPayload(config, e)), idempotencyKey);
  if (!result.ok) return result;
  const data = (result.data as { data?: { id: string }[] } | null)?.data ?? [];
  return { ok: true, ids: data.map((d) => d.id) };
}

// HMAC helpers for email: the unsubscribe link token and Resend's webhook
// signature (Svix scheme). Web Crypto only, no extra dependency.
import { timingSafeEqual } from 'node:crypto';

const enc = new TextEncoder();

async function hmac(key: Uint8Array, data: string): Promise<Buffer> {
  const cryptoKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Buffer.from(await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(data)));
}

function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- unsubscribe token ----------
// Never expires: an old email's link must keep working. It can only flip the
// broadcast opt-out of the user it names, nothing else.

export async function unsubscribeToken(secret: string, userId: string): Promise<string> {
  return (await hmac(enc.encode(secret), `unsubscribe:${userId}`)).toString('base64url');
}

export async function verifyUnsubscribeToken(secret: string, userId: string, token: string): Promise<boolean> {
  if (!userId || !token) return false;
  const expected = await hmac(enc.encode(secret), `unsubscribe:${userId}`);
  return safeEqual(expected, Buffer.from(token, 'base64url'));
}

// ---------- webhook signature (Svix) ----------
// Signed content is "<svix-id>.<svix-timestamp>.<raw body>", keyed with the
// base64 part of the "whsec_..." secret. The header may carry several
// space-separated "v1,<base64>" signatures (secret rotation).

export const WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

export interface WebhookHeaders {
  id: string | undefined;
  timestamp: string | undefined;
  signature: string | undefined;
}

export async function signWebhook(secret: string, id: string, timestamp: string, body: string): Promise<string> {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  return (await hmac(key, `${id}.${timestamp}.${body}`)).toString('base64');
}

export async function verifyWebhook(
  secret: string,
  headers: WebhookHeaders,
  rawBody: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<boolean> {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > WEBHOOK_TOLERANCE_SECONDS) return false;
  const expected = Buffer.from(await signWebhook(secret, id, timestamp, rawBody), 'base64');
  return signature.split(' ').some((part) => {
    const [version, sig] = part.split(',');
    return version === 'v1' && !!sig && safeEqual(expected, Buffer.from(sig, 'base64'));
  });
}

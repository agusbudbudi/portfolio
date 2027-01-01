// Server-side product events, sent to the same PostHog project as the browser
// (src/lib/analytics.ts) through PostHog's capture API. Used for business steps
// the browser can't be trusted to report once and only once (an account that is
// new, a payment an admin confirmed) and that ad blockers must not drop.
//
// - distinct_id is the account id, the same id the browser passes to identify(),
//   so server and browser events land on one person.
// - Only production deployments send (VERCEL_ENV=production), unless
//   POSTHOG_SERVER_DEBUG=1, so previews and tests stay out of the real data.
// - Best effort: a short timeout, errors are logged, never thrown. A request
//   must never fail or wait because analytics is slow: on Vercel the send is
//   handed to waitUntil (runs after the response); elsewhere it is awaited.
// - Properties carry ids, amounts and labels only. Never names, emails, phone
//   numbers, bank details or written answers (PRD 1, A3).

import { waitUntil } from '@vercel/functions';

export type ServerEventProps = Record<string, string | number | boolean | null | undefined>;

export interface ServerEvent {
  event: string;
  /** Account id (users.id). */
  distinctId: string;
  properties?: ServerEventProps;
}

type Env = Record<string, string | undefined>;

const DEFAULT_HOST = 'https://us.i.posthog.com';
const TIMEOUT_MS = 1500;

/** Project key when server events are enabled for this deployment, else null. */
export function serverAnalyticsKey(env: Env = process.env): string | null {
  const key = env.POSTHOG_KEY || env.VITE_POSTHOG_KEY;
  if (!key) return null;
  const enabled = env.VERCEL_ENV === 'production' || env.POSTHOG_SERVER_DEBUG === '1';
  return enabled ? key : null;
}

export function buildCapturePayload(apiKey: string, e: ServerEvent, now = new Date()) {
  const properties: ServerEventProps = {};
  for (const [k, v] of Object.entries(e.properties ?? {})) {
    if (v !== undefined) properties[k] = v;
  }
  return {
    api_key: apiKey,
    event: e.event,
    distinct_id: e.distinctId,
    timestamp: now.toISOString(),
    properties: { ...properties, $lib: 'mentorqa-api', source: 'server' },
  };
}

/**
 * Sends one event without holding up the response: on Vercel it runs through
 * waitUntil (the function stays alive until it settles); locally and in tests
 * (no request context, where waitUntil does nothing) it is awaited. Never rejects.
 */
export async function captureServerEvent(e: ServerEvent, env: Env = process.env): Promise<void> {
  const sending = sendServerEvent(e, env);
  if (env.VERCEL === '1') {
    waitUntil(sending);
    return;
  }
  await sending;
}

/** The send itself. Resolves when sent, skipped or failed; never rejects. */
async function sendServerEvent(e: ServerEvent, env: Env): Promise<void> {
  const key = serverAnalyticsKey(env);
  if (!key || !e.distinctId) return;
  const host = (env.POSTHOG_HOST || DEFAULT_HOST).replace(/\/+$/, '');
  try {
    const res = await fetch(`${host}/i/v0/e/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildCapturePayload(key, e)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.warn(`[analytics] ${e.event} not sent: HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[analytics] ${e.event} not sent:`, err instanceof Error ? err.message : err);
  }
}

/** Path the sign-in started on (`/qa-simulator/splitbill`), or null if it isn't a plain app path. */
export function cleanSourcePath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = value.split(/[?#]/)[0];
  return /^\/[A-Za-z0-9\-_/.]{0,200}$/.test(path) ? path : null;
}

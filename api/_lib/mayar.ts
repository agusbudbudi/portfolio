// Thin client for the Mayar Headless API V2 (https://docs.mayar.id/api-reference-v2).
// Only what online payment of a Portfolio Review needs: create a single payment
// request, read it back, close it. V1 was retired on 2026-10-01.
//
// Env: MAYAR_API_KEY (Bearer), MAYAR_API_BASE (default production
// https://api.mayar.id/hl/v2; sandbox https://api.mayar.io/hl/v2),
// MAYAR_WEBHOOK_TOKEN (secret path segment of the webhook URL; Mayar signs nothing).
import type { GatewayPaymentState } from '../../src/lib/onlinePayment.js';

const DEFAULT_BASE = 'https://api.mayar.id/hl/v2';
const TIMEOUT_MS = 10_000;

export class MayarError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'MayarError';
  }
}

/** Online payment can be offered: the API key and the webhook token are set. */
export function mayarConfigured(): boolean {
  return !!process.env.MAYAR_API_KEY && !!process.env.MAYAR_WEBHOOK_TOKEN;
}

function base(): string {
  return (process.env.MAYAR_API_BASE || DEFAULT_BASE).replace(/\/+$/, '');
}

type Envelope = { statusCode?: number; messages?: string; message?: string; data?: unknown };

async function call(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Record<string, unknown>> {
  const key = process.env.MAYAR_API_KEY;
  if (!key) throw new MayarError('MAYAR_API_KEY is not set', 500);
  let res: Response;
  try {
    res = await fetch(`${base()}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new MayarError(`Mayar unreachable: ${err instanceof Error ? err.message : String(err)}`, 502);
  }
  let json: Envelope = {};
  try { json = (await res.json()) as Envelope; } catch { /* not JSON */ }
  // The body statusCode is authoritative: some endpoints answer HTTP 200 with a failed body.
  const status = typeof json.statusCode === 'number' ? json.statusCode : res.status;
  if (!res.ok || status >= 400) {
    throw new MayarError(`Mayar ${method} ${path} failed: ${status} ${json.messages ?? json.message ?? ''}`.trim(), status);
  }
  return (typeof json.data === 'object' && json.data !== null ? json.data : {}) as Record<string, unknown>;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

export interface CreatePaymentInput {
  name: string;
  email: string;
  amount: number;
  description: string;
  redirectUrl: string;
  expiredAt: string;
  extraData: Record<string, string>;
}

export interface CreatedPayment {
  id: string;
  transactionId: string | null;
  url: string;
}

/** The hosted checkout link: `link` may be a full URL or a slug next to `linkUrl`/`paymentUrl`. */
function checkoutUrlOf(data: Record<string, unknown>): string | null {
  for (const key of ['link', 'linkUrl', 'linkPayment', 'paymentUrl']) {
    const v = str(data[key]);
    if (v && /^https:\/\//.test(v)) return v;
  }
  return null;
}

/** POST /payments/create: a single payment request with a hosted checkout page. */
export async function createPaymentRequest(input: CreatePaymentInput): Promise<CreatedPayment> {
  const data = await call('POST', '/payments/create', {
    name: input.name,
    email: input.email,
    amount: input.amount,
    description: input.description,
    redirectUrl: input.redirectUrl,
    expiredAt: input.expiredAt,
    extraData: input.extraData,
  });
  const id = str(data.id);
  const url = checkoutUrlOf(data);
  if (!id || !url) throw new MayarError('Mayar create payment: missing id or link', 502);
  return { id, transactionId: str(data.transactionId), url };
}

/** GET /payments/:id. Status values per the docs: unpaid, paid, closed. */
export async function readPaymentRequest(id: string): Promise<GatewayPaymentState> {
  const data = await call('GET', `/payments/${encodeURIComponent(id)}`);
  const status = typeof data.status === 'string' ? data.status.toLowerCase() : '';
  const amount = typeof data.amount === 'number' ? data.amount : Number.isFinite(Number(data.amount)) ? Number(data.amount) : null;
  return { paid: status === 'paid', closed: status === 'closed', amount };
}

/** Stop a payment request from being paid (best effort: a failure is logged, never fatal). */
export async function closePaymentRequest(id: string): Promise<void> {
  try {
    await call('POST', `/payments/${encodeURIComponent(id)}/close`);
  } catch (err) {
    console.error('mayar close failed', id, err);
  }
}
